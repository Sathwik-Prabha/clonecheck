import { GITHUB_OWNER_PATTERN, GITHUB_REPO_PATTERN } from './parseRepoUrl';
import { GitTreeEntry, RateLimitInfo, RepositoryInfo, ScanError, TreeEntryType } from './types';

const GITHUB_API_BASE = 'https://api.github.com';
const MAX_API_MESSAGE_LENGTH = 240;

const REQUEST_HEADERS: Record<string, string> = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
};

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

/**
 * Validates that an external GitHub repository URL uses HTTPS on github.com without credentials.
 * Falls back to the canonical repository URL when untrusted metadata fails validation.
 */
export function sanitizeGitHubHtmlUrl(
  candidate: unknown,
  fallbackOwner: string,
  fallbackRepo: string
): string {
  const canonical = `https://github.com/${encodeURIComponent(fallbackOwner)}/${encodeURIComponent(fallbackRepo)}`;
  if (typeof candidate !== 'string' || candidate.trim().length === 0) {
    return canonical;
  }

  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol === 'https:' &&
      parsed.hostname.toLowerCase() === 'github.com' &&
      parsed.port === '' &&
      !parsed.username &&
      !parsed.password
    ) {
      return parsed.href;
    }
  } catch {
    // Fall through to canonical URL
  }

  return canonical;
}

function parseRetryAfterSeconds(raw: string | null): number | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) {
    const seconds = Number.parseInt(trimmed, 10);
    return Number.isSafeInteger(seconds) && seconds >= 0 ? seconds : null;
  }
  const parsedDate = Date.parse(trimmed);
  if (!Number.isNaN(parsedDate)) {
    return Math.max(0, Math.ceil((parsedDate - Date.now()) / 1000));
  }
  return null;
}

export function parseRateLimitHeaders(headers: Headers): RateLimitInfo {
  const limitRaw = headers.get('x-ratelimit-limit');
  const remainingRaw = headers.get('x-ratelimit-remaining');
  const resetRaw = headers.get('x-ratelimit-reset');
  const retryAfterSeconds = parseRetryAfterSeconds(headers.get('retry-after'));

  const limit = limitRaw !== null && /^\d+$/.test(limitRaw) ? Number.parseInt(limitRaw, 10) : null;
  const remaining =
    remainingRaw !== null && /^\d+$/.test(remainingRaw)
      ? Number.parseInt(remainingRaw, 10)
      : null;

  let resetAt: string | null = null;
  if (resetRaw !== null && /^\d+$/.test(resetRaw)) {
    const epochSeconds = Number.parseInt(resetRaw, 10);
    const ms = epochSeconds * 1000;
    if (Number.isFinite(ms)) {
      const date = new Date(ms);
      if (!Number.isNaN(date.getTime())) {
        resetAt = date.toISOString();
      }
    }
  }

  if (resetAt === null && retryAfterSeconds !== null) {
    resetAt = new Date(Date.now() + retryAfterSeconds * 1000).toISOString();
  }

  return {
    limit,
    remaining,
    resetAt,
    ...(retryAfterSeconds !== null ? { retryAfterSeconds } : {}),
  };
}

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === 'AbortError') ||
    (error instanceof Error && error.name === 'AbortError')
  );
}

function sanitizeApiMessage(raw: unknown): string | undefined {
  if (typeof raw !== 'string') {
    return undefined;
  }
  const collapsed = raw.replace(/[\r\n\t]+/g, ' ').trim();
  if (!collapsed) {
    return undefined;
  }
  return collapsed.length > MAX_API_MESSAGE_LENGTH
    ? `${collapsed.slice(0, MAX_API_MESSAGE_LENGTH)}…`
    : collapsed;
}

async function safeReadJson(
  response: Response,
  signal?: AbortSignal
): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = await response.json();
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) {
      throw new ScanError('ABORTED', 'Scan cancelled by user.');
    }
    return null;
  }
}

function buildRateLimitMessage(rateLimit: RateLimitInfo, apiMessage?: string): string {
  const isSecondary =
    rateLimit.retryAfterSeconds !== undefined ||
    (rateLimit.remaining !== null && rateLimit.remaining > 0) ||
    (apiMessage !== undefined && /secondary|abuse detection/i.test(apiMessage));

  if (isSecondary) {
    if (rateLimit.retryAfterSeconds !== undefined) {
      return `GitHub API secondary rate limit triggered. Wait ${rateLimit.retryAfterSeconds} ${
        rateLimit.retryAfterSeconds === 1 ? 'second' : 'seconds'
      } before retrying.`;
    }
    return 'GitHub API secondary rate limit triggered. Wait a minute and try again.';
  }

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

async function performGitHubRequest(
  url: string,
  options: GitHubFetchOptions,
  context: { owner: string; repo: string; phase: 'metadata' | 'tree' }
): Promise<{ data: Record<string, unknown>; rateLimit: RateLimitInfo }> {
  if (options.signal?.aborted) {
    throw new ScanError('ABORTED', 'Scan cancelled by user.');
  }

  const fetchFn = options.fetchImpl ?? globalThis.fetch;

  let response: Response;
  try {
    response = await fetchFn(url, {
      method: 'GET',
      headers: REQUEST_HEADERS,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      ...(options.signal ? { signal: options.signal } : {}),
    });
  } catch (error) {
    if (options.signal?.aborted || isAbortError(error)) {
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
  const body = await safeReadJson(response, options.signal);
  const apiMessage = sanitizeApiMessage(body?.['message']);

  if (!response.ok) {
    if (response.status === 404) {
      if (context.phase === 'tree') {
        throw new ScanError(
          'API_ERROR',
          `Could not retrieve the Git tree for "${context.owner}/${context.repo}". The default branch ref may be missing or the repository may have no commits.`,
          {
            statusCode: 404,
            rateLimit,
            ...(apiMessage ? { details: apiMessage } : {}),
          }
        );
      }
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

    const isRateLimited =
      response.status === 429 ||
      (response.status === 403 &&
        (rateLimit.remaining === 0 ||
          rateLimit.retryAfterSeconds !== undefined ||
          (apiMessage !== undefined && /rate limit|abuse detection/i.test(apiMessage))));

    if (isRateLimited) {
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

  if (!body) {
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

function resolveValidatedOwner(candidate: unknown, fallback: string): string {
  if (typeof candidate === 'string' && GITHUB_OWNER_PATTERN.test(candidate)) {
    return candidate;
  }
  return fallback;
}

function resolveValidatedRepo(candidate: unknown, fallback: string): string {
  if (
    typeof candidate === 'string' &&
    candidate !== '.' &&
    candidate !== '..' &&
    GITHUB_REPO_PATTERN.test(candidate)
  ) {
    return candidate;
  }
  return fallback;
}

export async function fetchRepositoryMetadata(
  owner: string,
  repo: string,
  options: GitHubFetchOptions = {}
): Promise<RepoMetadataResult> {
  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const { data, rateLimit } = await performGitHubRequest(url, options, {
    owner,
    repo,
    phase: 'metadata',
  });

  if (data['private'] === true) {
    throw new ScanError(
      'NOT_FOUND_OR_PRIVATE',
      `Repository "${owner}/${repo}" is private. CloneCheck only inspects public repositories.`,
      { rateLimit }
    );
  }

  const defaultBranchRaw = data['default_branch'];
  if (
    typeof defaultBranchRaw !== 'string' ||
    defaultBranchRaw.trim().length === 0 ||
    defaultBranchRaw === '.' ||
    defaultBranchRaw === '..'
  ) {
    throw new ScanError(
      'API_ERROR',
      `GitHub did not report a valid default branch for "${owner}/${repo}".`,
      { rateLimit }
    );
  }

  const ownerObj =
    data['owner'] && typeof data['owner'] === 'object' && !Array.isArray(data['owner'])
      ? (data['owner'] as Record<string, unknown>)
      : null;

  const resolvedOwner = resolveValidatedOwner(ownerObj?.['login'], owner);
  const resolvedRepo = resolveValidatedRepo(data['name'], repo);
  const fullNameRaw = data['full_name'];
  const fullName =
    typeof fullNameRaw === 'string' && fullNameRaw.trim().length > 0
      ? fullNameRaw.trim()
      : `${resolvedOwner}/${resolvedRepo}`;
  const description = typeof data['description'] === 'string' ? data['description'] : null;

  return {
    repository: {
      owner: resolvedOwner,
      repo: resolvedRepo,
      fullName,
      htmlUrl: sanitizeGitHubHtmlUrl(data['html_url'], resolvedOwner, resolvedRepo),
      defaultBranch: defaultBranchRaw,
      description,
    },
    rateLimit,
  };
}

function normalizeTreeType(raw: unknown): TreeEntryType | null {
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
  const safeOwner = resolveValidatedOwner(owner, owner);
  const safeRepo = resolveValidatedRepo(repo, repo);
  const encodedBranch = encodeURIComponent(defaultBranch);
  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(safeOwner)}/${encodeURIComponent(safeRepo)}/git/trees/${encodedBranch}?recursive=1`;

  const { data, rateLimit } = await performGitHubRequest(url, options, {
    owner: safeOwner,
    repo: safeRepo,
    phase: 'tree',
  });

  const rawTree = data['tree'];
  if (!Array.isArray(rawTree)) {
    throw new ScanError(
      'API_ERROR',
      'GitHub Git Trees API response did not contain a valid tree array.',
      { rateLimit }
    );
  }

  const entries: GitTreeEntry[] = [];
  for (const item of rawTree) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      continue;
    }
    const record = item as Record<string, unknown>;
    const path = record['path'];
    if (typeof path !== 'string' || path.length === 0) {
      continue;
    }
    const type = normalizeTreeType(record['type']);
    if (!type) {
      continue;
    }
    const mode = typeof record['mode'] === 'string' ? record['mode'] : undefined;
    const sha = typeof record['sha'] === 'string' ? record['sha'] : undefined;
    const size =
      typeof record['size'] === 'number' && Number.isFinite(record['size'])
        ? record['size']
        : undefined;

    entries.push({
      path,
      type,
      ...(mode !== undefined ? { mode } : {}),
      ...(sha !== undefined ? { sha } : {}),
      ...(size !== undefined ? { size } : {}),
    });
  }

  return {
    treeSha: typeof data['sha'] === 'string' ? data['sha'] : '',
    truncated: data['truncated'] === true,
    entries,
    rateLimit,
  };
}
