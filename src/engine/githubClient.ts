import { GitTreeEntry, RateLimitInfo, RepositoryInfo, ScanError, TreeEntryType } from './types';

const GITHUB_API_BASE = 'https://api.github.com';

const REQUEST_HEADERS: Record<string, string> = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
};

interface GitHubRepoApiResponse {
  readonly name?: string;
  readonly full_name?: string;
  readonly html_url?: string;
  readonly default_branch?: string;
  readonly description?: string | null;
  readonly private?: boolean;
  readonly owner?: {
    readonly login?: string;
  };
  readonly message?: string;
}

interface GitHubTreeApiItem {
  readonly path?: string;
  readonly mode?: string;
  readonly type?: string;
  readonly sha?: string;
  readonly size?: number;
}

interface GitHubTreeApiResponse {
  readonly sha?: string;
  readonly truncated?: boolean;
  readonly tree?: readonly GitHubTreeApiItem[];
  readonly message?: string;
}

export interface GitHubFetchOptions {
  readonly signal?: AbortSignal;
  readonly fetchImpl?: typeof fetch;
}

export interface RepoMetadataResult {
  readonly repository: Omit<RepositoryInfo, 'treeSha'>;
  readonly rateLimit: RateLimitInfo;
}

export interface RepoTreeResult {
  readonly treeSha: string;
  readonly truncated: boolean;
  readonly entries: readonly GitTreeEntry[];
  readonly rateLimit: RateLimitInfo;
}

export function parseRateLimitHeaders(headers: Headers): RateLimitInfo {
  const limitRaw = headers.get('x-ratelimit-limit');
  const remainingRaw = headers.get('x-ratelimit-remaining');
  const resetRaw = headers.get('x-ratelimit-reset');

  const limit = limitRaw !== null && /^\d+$/.test(limitRaw) ? Number.parseInt(limitRaw, 10) : null;
  const remaining =
    remainingRaw !== null && /^\d+$/.test(remainingRaw)
      ? Number.parseInt(remainingRaw, 10)
      : null;

  let resetAt: string | null = null;
  if (resetRaw !== null && /^\d+$/.test(resetRaw)) {
    const epochSeconds = Number.parseInt(resetRaw, 10);
    resetAt = new Date(epochSeconds * 1000).toISOString();
  }

  return { limit, remaining, resetAt };
}

async function safeReadJson<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === 'AbortError') ||
    (error instanceof Error && error.name === 'AbortError')
  );
}

function buildRateLimitMessage(rateLimit: RateLimitInfo, apiMessage?: string): string {
  const base =
    'GitHub API unauthenticated rate limit exceeded (60 requests/hour per IP address).';
  if (rateLimit.resetAt) {
    return `${base} Rate limit resets at ${rateLimit.resetAt}.`;
  }
  if (apiMessage) {
    return `${base} ${apiMessage}`;
  }
  return `${base} Wait a few minutes and try again.`;
}

async function performGitHubRequest<T>(
  url: string,
  options: GitHubFetchOptions,
  context: { owner: string; repo: string; phase: 'metadata' | 'tree' }
): Promise<{ data: T; rateLimit: RateLimitInfo }> {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;

  let response: Response;
  try {
    response = await fetchFn(url, {
      method: 'GET',
      headers: REQUEST_HEADERS,
      ...(options.signal ? { signal: options.signal } : {}),
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw new ScanError('ABORTED', 'Scan cancelled by user.');
    }
    throw new ScanError(
      'NETWORK_ERROR',
      'Unable to reach the GitHub API. Check your internet connection, proxy/firewall settings, or try again shortly.',
      {
        details: error instanceof Error ? error.message : String(error),
      }
    );
  }

  const rateLimit = parseRateLimitHeaders(response.headers);
  const body = await safeReadJson<T & { message?: string }>(response);
  const apiMessage =
    body && typeof body === 'object' && typeof body.message === 'string'
      ? body.message
      : undefined;

  if (!response.ok) {
    if (response.status === 404) {
      throw new ScanError(
        'NOT_FOUND_OR_PRIVATE',
        `Repository "${context.owner}/${context.repo}" was not found or is private. CloneCheck only inspects public GitHub repositories without credentials.`,
        {
          statusCode: 404,
          rateLimit,
          ...(apiMessage ? { details: apiMessage } : {}),
        }
      );
    }

    if (
      response.status === 429 ||
      (response.status === 403 &&
        (rateLimit.remaining === 0 ||
          (apiMessage !== undefined && /rate limit/i.test(apiMessage))))
    ) {
      throw new ScanError('RATE_LIMITED', buildRateLimitMessage(rateLimit, apiMessage), {
        statusCode: response.status,
        rateLimit,
        ...(apiMessage ? { details: apiMessage } : {}),
      });
    }

    if (response.status === 409 && context.phase === 'tree') {
      throw new ScanError(
        'EMPTY_REPOSITORY',
        `Repository "${context.owner}/${context.repo}" appears to be empty (it has no commits or Git tree to analyze).`,
        {
          statusCode: 409,
          rateLimit,
          ...(apiMessage ? { details: apiMessage } : {}),
        }
      );
    }

    throw new ScanError(
      'API_ERROR',
      `GitHub API returned HTTP ${response.status}${apiMessage ? `: ${apiMessage}` : '.'}`,
      {
        statusCode: response.status,
        rateLimit,
        ...(apiMessage ? { details: apiMessage } : {}),
      }
    );
  }

  if (!body || typeof body !== 'object') {
    throw new ScanError(
      'API_ERROR',
      context.phase === 'tree'
        ? "GitHub API returned an incomplete or non-JSON Git tree response. Very large repositories can exceed GitHub's recursive tree payload or timeout limits."
        : 'GitHub API returned an unexpected non-JSON response.',
      { statusCode: response.status, rateLimit }
    );
  }

  return { data: body, rateLimit };
}

export async function fetchRepositoryMetadata(
  owner: string,
  repo: string,
  options: GitHubFetchOptions = {}
): Promise<RepoMetadataResult> {
  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const { data, rateLimit } = await performGitHubRequest<GitHubRepoApiResponse>(url, options, {
    owner,
    repo,
    phase: 'metadata',
  });

  if (data.private) {
    throw new ScanError(
      'NOT_FOUND_OR_PRIVATE',
      `Repository "${owner}/${repo}" is private. CloneCheck only inspects public repositories.`,
      { rateLimit }
    );
  }

  if (!data.default_branch) {
    throw new ScanError(
      'API_ERROR',
      `GitHub did not report a default branch for "${owner}/${repo}".`,
      { rateLimit }
    );
  }

  const resolvedOwner = data.owner?.login ?? owner;
  const resolvedRepo = data.name ?? repo;

  return {
    repository: {
      owner: resolvedOwner,
      repo: resolvedRepo,
      fullName: data.full_name ?? `${resolvedOwner}/${resolvedRepo}`,
      htmlUrl: data.html_url ?? `https://github.com/${resolvedOwner}/${resolvedRepo}`,
      defaultBranch: data.default_branch,
      description: data.description ?? null,
    },
    rateLimit,
  };
}

function normalizeTreeType(raw: string | undefined): TreeEntryType | null {
  if (raw === 'blob' || raw === 'tree' || raw === 'commit') {
    return raw;
  }
  return null;
}

export async function fetchRepositoryTree(
  owner: string,
  repo: string,
  defaultBranch: string,
  options: GitHubFetchOptions = {}
): Promise<RepoTreeResult> {
  const encodedBranch = encodeURIComponent(defaultBranch);
  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodedBranch}?recursive=1`;

  const { data, rateLimit } = await performGitHubRequest<GitHubTreeApiResponse>(url, options, {
    owner,
    repo,
    phase: 'tree',
  });

  if (!Array.isArray(data.tree)) {
    throw new ScanError(
      'API_ERROR',
      'GitHub Git Trees API response did not contain a valid tree array.',
      { rateLimit }
    );
  }

  const entries: GitTreeEntry[] = [];
  for (const item of data.tree) {
    if (typeof item.path !== 'string' || item.path.length === 0) {
      continue;
    }
    const type = normalizeTreeType(item.type);
    if (!type) {
      continue;
    }
    entries.push({
      path: item.path,
      type,
      ...(item.mode !== undefined ? { mode: item.mode } : {}),
      ...(item.sha !== undefined ? { sha: item.sha } : {}),
      ...(item.size !== undefined ? { size: item.size } : {}),
    });
  }

  return {
    treeSha: data.sha ?? '',
    truncated: data.truncated === true,
    entries,
    rateLimit,
  };
}
