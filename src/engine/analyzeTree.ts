import {
  CompatibilityIssue,
  CompatibilityReport,
  CompatibilityRule,
  GitTreeEntry,
  OperatingSystem,
  OsCompatibilityStatus,
  OsSummary,
  RateLimitInfo,
  RepositoryInfo,
} from './types';
import { DEFAULT_RULES } from './rules';
import { comparePaths } from './rules/pathUtils';

export const REPORT_DISCLAIMER =
  'CloneCheck inspects repository file and directory paths only. Passing path checks does not guarantee that a repository will clone cleanly under non-standard filesystem mounts, or that its code will build or run—symlinks, Git submodules, line endings (CRLF/LF), file permissions, platform-specific toolchains, and runtime dependencies are outside path compatibility analysis.';

export const TRUNCATION_WARNING_MESSAGE =
  'GitHub returned a truncated Git tree because this repository exceeds the recursive tree API response limit. Unlisted paths were not analyzed; this scan is incomplete and cannot confirm cross-platform compatibility.';

const OS_METADATA: Record<OperatingSystem, { label: string; filesystemNote: string }> = {
  windows: {
    label: 'Windows',
    filesystemNote:
      'Assumes standard NTFS/Win32 behavior (case-insensitive by default; 260-char MAX_PATH unless LongPathsEnabled and core.longpaths are enabled).',
  },
  macos: {
    label: 'macOS',
    filesystemNote:
      'Assumes default APFS/HFS+ behavior (case-insensitive and normalization-sensitive/insensitive; Finder translates ":" to "/").',
  },
  linux: {
    label: 'Linux',
    filesystemNote:
      'Assumes standard POSIX filesystems such as ext4/XFS/Btrfs (case-sensitive, 255-byte component limit, 4096-byte PATH_MAX). Mounted FAT/NTFS/WSL drives may impose Windows restrictions.',
  },
};

export interface AnalyzeTreeOptions {
  readonly repository: RepositoryInfo;
  readonly entries: readonly GitTreeEntry[];
  readonly truncated: boolean;
  readonly rateLimit?: RateLimitInfo | null;
  readonly rules?: readonly CompatibilityRule[];
  readonly analyzedAt?: string;
}

function resolveOsStatus(
  confirmedCount: number,
  conditionalCount: number,
  truncated: boolean
): OsCompatibilityStatus {
  if (truncated) {
    if (confirmedCount > 0) return 'incomplete-incompatible';
    if (conditionalCount > 0) return 'incomplete-conditional';
    return 'incomplete-clear';
  }
  if (confirmedCount > 0) return 'incompatible';
  if (conditionalCount > 0) return 'conditional';
  return 'clear';
}

function buildOsSummary(
  os: OperatingSystem,
  issues: readonly CompatibilityIssue[],
  truncated: boolean
): OsSummary {
  let confirmedCount = 0;
  let conditionalCount = 0;

  for (const issue of issues) {
    if (!issue.platforms.includes(os)) {
      continue;
    }
    if (issue.certainty === 'confirmed') {
      confirmedCount += 1;
    } else {
      conditionalCount += 1;
    }
  }

  const meta = OS_METADATA[os];
  return {
    os,
    label: meta.label,
    status: resolveOsStatus(confirmedCount, conditionalCount, truncated),
    confirmedCount,
    conditionalCount,
    totalCount: confirmedCount + conditionalCount,
    filesystemNote: meta.filesystemNote,
  };
}

function sortIssues(issues: readonly CompatibilityIssue[]): CompatibilityIssue[] {
  const certaintyRank = { confirmed: 0, conditional: 1 } as const;
  const severityRank = { error: 0, warning: 1 } as const;

  return [...issues].sort((a, b) => {
    const certDiff = certaintyRank[a.certainty] - certaintyRank[b.certainty];
    if (certDiff !== 0) return certDiff;

    const sevDiff = severityRank[a.severity] - severityRank[b.severity];
    if (sevDiff !== 0) return sevDiff;

    const pathDiff = comparePaths(a.path, b.path);
    if (pathDiff !== 0) return pathDiff;

    const ruleDiff = comparePaths(a.ruleId, b.ruleId);
    if (ruleDiff !== 0) return ruleDiff;

    return comparePaths(a.id, b.id);
  });
}

/**
 * Pure, deterministic filesystem compatibility analyzer.
 * Accepts any Git tree entry list (from GitHub API or synthetic tests) and returns
 * a structured compatibility report for Windows, macOS, and Linux.
 */
export function analyzeTree(options: AnalyzeTreeOptions): CompatibilityReport {
  const startMs = performance.now();
  const rules = options.rules ?? DEFAULT_RULES;

  const rawIssues: CompatibilityIssue[] = [];
  for (const rule of rules) {
    rawIssues.push(...rule.analyze(options.entries));
  }

  const sortedIssues = sortIssues(rawIssues);

  let fileCount = 0;
  let directoryCount = 0;
  let submoduleCount = 0;

  for (const entry of options.entries) {
    if (entry.type === 'blob') {
      fileCount += 1;
    } else if (entry.type === 'tree') {
      directoryCount += 1;
    } else if (entry.type === 'commit') {
      submoduleCount += 1;
    }
  }

  const summaries: Record<OperatingSystem, OsSummary> = {
    windows: buildOsSummary('windows', sortedIssues, options.truncated),
    macos: buildOsSummary('macos', sortedIssues, options.truncated),
    linux: buildOsSummary('linux', sortedIssues, options.truncated),
  };

  const durationMs = Math.max(0, Math.round(performance.now() - startMs));

  return {
    schemaVersion: '1.0.0',
    tool: 'CloneCheck',
    repository: options.repository,
    scanStatus: options.truncated ? 'partial' : 'complete',
    truncated: options.truncated,
    truncationWarning: options.truncated ? TRUNCATION_WARNING_MESSAGE : null,
    stats: {
      totalEntries: options.entries.length,
      fileCount,
      directoryCount,
      submoduleCount,
      analyzedAt: options.analyzedAt ?? new Date().toISOString(),
      durationMs,
    },
    rateLimit: options.rateLimit ?? null,
    summaries,
    issues: sortedIssues,
    disclaimer: REPORT_DISCLAIMER,
  };
}
