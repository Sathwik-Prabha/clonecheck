import { ParsedRepoUrl, ScanError } from './types';

const GITHUB_HOSTS = new Set(['github.com', 'www.github.com']);
const GITHUB_SSH_HOST = 'github.com';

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
 * Parses and validates a public GitHub repository reference:
 * - HTTPS URL (`https://github.com/owner/repo[.git]`)
 * - SCP-style SSH (`git@github.com:owner/repo[.git]`)
 * - Standard SSH URI (`ssh://git@github.com/owner/repo[.git]`)
 * - Shorthand (`owner/repo` or `github.com/owner/repo`)
 *
 * Always normalizes accepted inputs to the canonical HTTPS repository URL so CloneCheck
 * inspects public repository metadata via the GitHub REST API without using SSH.
 */
export function parseGitHubRepoUrl(rawInput: string): ParsedRepoUrl {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new ScanError(
      'INVALID_URL',
      'Enter a public GitHub repository URL, SSH URI (git@github.com:owner/repo.git or ssh://git@github.com/owner/repo.git), or owner/repo shorthand.'
    );
  }

  // Support standard GitHub SSH URI (`ssh://git@github.com/owner/repo.git`)
  if (/^ssh:\/\//i.test(trimmed)) {
    return parseGitHubSshUri(trimmed);
  }

  // Support SCP-style GitHub SSH shorthand (`git@github.com:owner/repo.git`)
  if (/^git@github\.com:/i.test(trimmed)) {
    const sshMatch = /^git@github\.com:([^/]+)\/([^/]+)\/?$/i.exec(trimmed);
    if (sshMatch && sshMatch[1] && sshMatch[2]) {
      return validateAndBuild(sshMatch[1], stripGitSuffix(sshMatch[2]), null);
    }
    throw new ScanError(
      'INVALID_URL',
      'Invalid GitHub SSH repository reference. Use git@github.com:owner/repository.git or ssh://git@github.com/owner/repository.git.'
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
      'Invalid repository format. Use https://github.com/owner/repository, git@github.com:owner/repository.git, ssh://git@github.com/owner/repository.git, or owner/repository.'
    );
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new ScanError(
      'INVALID_URL',
      'Unsupported URL protocol. Use https://github.com/owner/repository, ssh://git@github.com/owner/repository.git, git@github.com:owner/repository.git, or owner/repository.'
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

function parseGitHubSshUri(trimmed: string): ParsedRepoUrl {
  if (trimmed.includes('\\')) {
    throw new ScanError(
      'INVALID_URL',
      'Invalid GitHub SSH URI path. Use ssh://git@github.com/owner/repository.git.'
    );
  }

  if (trimmed.includes('?') || trimmed.includes('#')) {
    throw new ScanError(
      'INVALID_URL',
      'Query strings and fragments are not supported in GitHub SSH URIs. Use ssh://git@github.com/owner/repository.git.'
    );
  }

  // Reject any password delimiter in userinfo, including empty password (`ssh://git:@github.com/...`)
  if (/^ssh:\/\/[^/@]*:[^/@]*@/i.test(trimmed)) {
    throw new ScanError(
      'INVALID_URL',
      'Passwords are not allowed in GitHub SSH URIs. Use ssh://git@github.com/owner/repository.git.'
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ScanError(
      'INVALID_URL',
      'Invalid GitHub SSH URI. Use ssh://git@github.com/owner/repository.git.'
    );
  }

  if (parsed.protocol !== 'ssh:') {
    throw new ScanError(
      'INVALID_URL',
      'Invalid GitHub SSH URI. Use ssh://git@github.com/owner/repository.git.'
    );
  }

  if (parsed.hostname.toLowerCase() !== GITHUB_SSH_HOST) {
    throw new ScanError(
      'INVALID_URL',
      `Host "${parsed.hostname || '(empty)'}" is not supported. GitHub SSH URIs must target github.com.`
    );
  }

  if (parsed.password !== '') {
    throw new ScanError(
      'INVALID_URL',
      'Passwords are not allowed in GitHub SSH URIs. Use ssh://git@github.com/owner/repository.git.'
    );
  }

  if (parsed.username !== 'git') {
    throw new ScanError(
      'INVALID_URL',
      'GitHub SSH URIs must use the "git" username (ssh://git@github.com/owner/repository.git).'
    );
  }

  if (parsed.port !== '') {
    throw new ScanError(
      'INVALID_URL',
      'Custom ports are not supported in GitHub SSH URIs. Use ssh://git@github.com/owner/repository.git.'
    );
  }

  if (parsed.search !== '' || parsed.hash !== '') {
    throw new ScanError(
      'INVALID_URL',
      'Query strings and fragments are not supported in GitHub SSH URIs. Use ssh://git@github.com/owner/repository.git.'
    );
  }

  // Validate raw path portion directly so dot traversal (`..`) and empty segments (`//`) cannot be silently normalized away
  const authorityEnd = trimmed.indexOf('/', 'ssh://'.length);
  if (authorityEnd === -1) {
    throw new ScanError(
      'INVALID_URL',
      'GitHub SSH URI must include both owner and repository (ssh://git@github.com/owner/repository.git).'
    );
  }

  const rawPath = trimmed.slice(authorityEnd);
  if (/%2f/i.test(rawPath) || rawPath.includes('//')) {
    throw new ScanError(
      'INVALID_URL',
      'Malformed path in GitHub SSH URI. Use ssh://git@github.com/owner/repository.git.'
    );
  }

  const strippedPath = rawPath.replace(/^\//, '').replace(/\/$/, '');
  const rawSegments = strippedPath.split('/');

  if (rawSegments.length !== 2 || !rawSegments[0] || !rawSegments[1]) {
    throw new ScanError(
      'INVALID_URL',
      'GitHub SSH URI must contain exactly owner and repository segments (ssh://git@github.com/owner/repository.git).'
    );
  }

  const owner = decodeSafe(rawSegments[0]);
  const repoRaw = decodeSafe(rawSegments[1]);

  if (owner === '.' || owner === '..' || repoRaw === '.' || repoRaw === '..') {
    throw new ScanError(
      'INVALID_URL',
      'Malformed path in GitHub SSH URI. Use ssh://git@github.com/owner/repository.git.'
    );
  }

  return validateAndBuild(owner, stripGitSuffix(repoRaw), null);
}

/**
 * Validates a repository input string against `parseGitHubRepoUrl`.
 * Returns `null` when accepted (HTTPS URL, SCP/URI SSH, or `owner/repo` shorthand)
 * or the human-readable validation error message when invalid.
 */
export function validateGitHubRepoInput(rawInput: string): string | null {
  try {
    parseGitHubRepoUrl(rawInput);
    return null;
  } catch (error) {
    return error instanceof Error
      ? error.message
      : 'Invalid GitHub repository URL, SSH URI, or shorthand.';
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
