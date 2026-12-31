import { analyzeTree } from './analyzeTree';
import { fetchRepositoryMetadata, fetchRepositoryTree, GitHubFetchOptions } from './githubClient';
import { parseGitHubRepoUrl } from './parseRepoUrl';
import { CompatibilityReport, CompatibilityRule, ScanError, ScanStage } from './types';

export interface ScanProgressEvent {
  readonly stage: Exclude<ScanStage, 'idle' | 'error'>;
  readonly message: string;
  readonly note?: string | null;
}

export interface ScanRepositoryOptions extends GitHubFetchOptions {
  readonly onProgress?: (event: ScanProgressEvent) => void;
  readonly rules?: readonly CompatibilityRule[];
}

/**
 * End-to-end public GitHub repository path compatibility scan.
 * Never clones, downloads file contents, or executes repository code.
 */
export async function scanGitHubRepository(
  rawUrl: string,
  options: ScanRepositoryOptions = {}
): Promise<CompatibilityReport> {
  options.onProgress?.({
    stage: 'validating',
    message: 'Validating GitHub repository URL…',
  });

  const parsed = parseGitHubRepoUrl(rawUrl);

  options.onProgress?.({
    stage: 'fetching-metadata',
    message: `Fetching metadata and default branch for ${parsed.owner}/${parsed.repo}…`,
    note: parsed.note,
  });

  const metadata = await fetchRepositoryMetadata(parsed.owner, parsed.repo, options);

  options.onProgress?.({
    stage: 'fetching-tree',
    message: `Retrieving Git file tree for branch "${metadata.repository.defaultBranch}"…`,
    note: parsed.note,
  });

  const treeResult = await fetchRepositoryTree(
    metadata.repository.owner,
    metadata.repository.repo,
    metadata.repository.defaultBranch,
    options
  );

  if (options.signal?.aborted) {
    throw new ScanError('ABORTED', 'Scan cancelled by user.');
  }

  options.onProgress?.({
    stage: 'analyzing',
    message: `Analyzing ${treeResult.entries.length.toLocaleString()} ${
      treeResult.entries.length === 1 ? 'path' : 'paths'
    } across compatibility rules…`,
    note: parsed.note,
  });

  const report = analyzeTree({
    repository: {
      ...metadata.repository,
      treeSha: treeResult.treeSha,
    },
    entries: treeResult.entries,
    truncated: treeResult.truncated,
    rateLimit: treeResult.rateLimit,
    ...(options.rules ? { rules: options.rules } : {}),
  });

  options.onProgress?.({
    stage: 'complete',
    message: report.truncated
      ? 'Scan finished with incomplete tree warning.'
      : 'Scan complete.',
    note: parsed.note,
  });

  return report;
}

export * from './types';
export * from './parseRepoUrl';
export * from './githubClient';
export * from './analyzeTree';
export * from './exporters';
export * from './rules';
