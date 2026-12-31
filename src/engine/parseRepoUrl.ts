import { ParsedRepoUrl, ScanError } from './types';

const GITHUB_HOSTS = new Set(['github.com', 'www.github.com']);

// GitHub username/org rules: 1-39 chars, alphanumeric or single hyphens, no leading/trailing/consecutive hyphens
export const GITHUB_OWNER_PATTERN = /^(?!.*--)[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

// GitHub repository name rules: alphanumeric, dot, underscore, hyphen; cannot be "." or ".."
export const GITHUB_REPO_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;

// Reserved top-level GitHub routes that are never repository owners
const RESERVED_OWNER_SEGMENTS = new Set([
  'about',
  'account',
  'collections',
  'contact',
  'customer-stories',
  'enterprise',
  'events',
  'explore',
  'features',
  'issues',
  'login',
  'logout',
  'marketplace',
  'new',
  'notifications',
  'organizations',
  'orgs',
  'pricing',
  'pulls',
  'search',
  'security',
  'settings',
  'signup',
  'site',
  'sponsors',
  'team',
  'topics',
  'trending',
]);

/**
 * Parses and validates a public GitHub repository URL (HTTPS, SSH, or `owner/repo` shorthand).
 * Always resolves to the repository root so CloneCheck can inspect its default branch.
 */
export function parseGitHubRepoUrl(rawInput: string): ParsedRepoUrl {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new ScanError(
      'INVALID_URL',
      'Enter a public GitHub repository URL (for example, https://github.com/owner/repository).'
    );
  }

  // Support standard GitHub SSH shorthand (`git@github.com:owner/repo.git`)
  if (/^git@github\.com:/i.test(trimmed)) {
    const sshMatch = /^git@github\.com:([^/]+)\/([^/]+)\/?$/i.exec(trimmed);
    if (sshMatch && sshMatch[1] && sshMatch[2]) {
      return validateAndBuild(sshMatch[1], stripGitSuffix(sshMatch[2]), null);
    }
    throw new ScanError(
      'INVALID_URL',
      'Invalid GitHub SSH URL. Use https://github.com/owner/repository.'
    );
  }

  // Allow owner/repo shorthand when there is no scheme, port, or spaces
  if (
    !trimmed.includes('://') &&
    !trimmed.includes(' ') &&
    !trimmed.includes(':') &&
    !/^(?:www\.)?github\.com(?:\/|$)/i.test(trimmed)
  ) {
    const shorthandParts = trimmed.replace(/^\/+|\/+$/g, '').split('/');
    if (shorthandParts.length === 2 && shorthandParts[0] && shorthandParts[1]) {
      const repoClean = stripGitSuffix(shorthandParts[1]);
      return validateAndBuild(shorthandParts[0], repoClean, null);
    }
  }

  // Normalize missing protocol for github.com/owner/repo
  const urlCandidate = /^(?:www\.)?github\.com\//i.test(trimmed)
    ? `https://${trimmed}`
    : trimmed;

  let parsed: URL;
  try {
    parsed = new URL(urlCandidate);
  } catch {
    throw new ScanError(
      'INVALID_URL',
      'Invalid URL format. Provide a GitHub repository URL such as https://github.com/owner/repository.'
    );
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new ScanError(
      'INVALID_URL',
      'Unsupported URL protocol. Use an https://github.com/owner/repository URL.'
    );
  }

  if (!GITHUB_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new ScanError(
      'INVALID_URL',
      `Host "${parsed.hostname}" is not supported. CloneCheck analyzes public repositories hosted on github.com.`
    );
  }

  if (parsed.port !== '') {
    throw new ScanError(
      'INVALID_URL',
      'Custom ports are not supported. Use a standard https://github.com/owner/repository URL.'
    );
  }

  if (parsed.username || parsed.password) {
    throw new ScanError(
      'INVALID_URL',
      'Remove credentials from the URL. CloneCheck only inspects public repositories without authentication.'
    );
  }

  const segments = parsed.pathname
    .split('/')
    .map((segment) => decodeSafe(segment))
    .filter((segment) => segment.length > 0);

  if (segments.length < 2 || !segments[0] || !segments[1]) {
    throw new ScanError(
      'INVALID_URL',
      'The URL must include both a repository owner and name (https://github.com/owner/repository).'
    );
  }

  const owner = segments[0];
  const repo = stripGitSuffix(segments[1]);

  let note: string | null = null;
  if (segments.length > 2) {
    const subRoute = segments[2]?.toLowerCase();
    if (subRoute === 'tree' || subRoute === 'blob' || subRoute === 'commits') {
      note =
        'Subpath ignored — CloneCheck inspects the complete repository tree of the default branch.';
    } else {
      throw new ScanError(
        'INVALID_URL',
        'Provide the repository URL (https://github.com/owner/repository) rather than an issue, pull request, or settings page.'
      );
    }
  }

  return validateAndBuild(owner, repo, note);
}

/**
 * Validates a repository input string against `parseGitHubRepoUrl`.
 * Returns `null` when accepted (HTTPS URL, SSH URL, or `owner/repo` shorthand)
 * or the human-readable validation error message when invalid.
 */
export function validateGitHubRepoInput(rawInput: string): string | null {
  try {
    parseGitHubRepoUrl(rawInput);
    return null;
  } catch (error) {
    return error instanceof Error
      ? error.message
      : 'Invalid GitHub repository URL or shorthand.';
  }
}

function stripGitSuffix(name: string): string {
  return name.replace(/\.git$/i, '');
}

function decodeSafe(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function validateAndBuild(owner: string, repo: string, note: string | null): ParsedRepoUrl {
  if (RESERVED_OWNER_SEGMENTS.has(owner.toLowerCase())) {
    throw new ScanError(
      'INVALID_URL',
      `"${owner}" is a reserved GitHub route, not a repository owner.`
    );
  }

  if (!GITHUB_OWNER_PATTERN.test(owner)) {
    throw new ScanError(
      'INVALID_URL',
      `"${owner}" is not a valid GitHub owner or organization name.`
    );
  }

  if (!GITHUB_REPO_PATTERN.test(repo) || repo === '.' || repo === '..') {
    throw new ScanError(
      'INVALID_URL',
      `"${repo}" is not a valid GitHub repository name.`
    );
  }

  return {
    owner,
    repo,
    canonicalUrl: `https://github.com/${owner}/${repo}`,
    note,
  };
}
