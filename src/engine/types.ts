export type OperatingSystem = 'windows' | 'macos' | 'linux';

export type IssueCertainty = 'confirmed' | 'conditional';

export type IssueSeverity = 'error' | 'warning';

export type RuleId =
  | 'windows-reserved-names'
  | 'forbidden-characters'
  | 'case-collisions'
  | 'trailing-spaces-periods'
  | 'path-length'
  | 'unicode-normalization';

export type TreeEntryType = 'blob' | 'tree' | 'commit';

export interface GitTreeEntry {
  readonly path: string;
  readonly type: TreeEntryType;
  readonly mode?: string;
  readonly sha?: string;
  readonly size?: number;
}

export interface CompatibilityIssue {
  readonly id: string;
  readonly ruleId: RuleId;
  readonly ruleName: string;
  readonly certainty: IssueCertainty;
  readonly severity: IssueSeverity;
  readonly platforms: readonly OperatingSystem[];
  readonly path: string;
  readonly relatedPaths?: readonly string[];
  readonly segment?: string;
  readonly summary: string;
  readonly explanation: string;
  readonly suggestedFix: string;
}

export interface CompatibilityRule {
  readonly id: RuleId;
  readonly name: string;
  readonly description: string;
  analyze(entries: readonly GitTreeEntry[]): CompatibilityIssue[];
}

export type OsCompatibilityStatus =
  | 'clear'
  | 'conditional'
  | 'incompatible'
  | 'incomplete-clear'
  | 'incomplete-conditional'
  | 'incomplete-incompatible';

export interface OsSummary {
  readonly os: OperatingSystem;
  readonly label: string;
  readonly status: OsCompatibilityStatus;
  readonly confirmedCount: number;
  readonly conditionalCount: number;
  readonly totalCount: number;
  readonly filesystemNote: string;
}

export type ScanStatus = 'complete' | 'partial';

export interface RepositoryInfo {
  readonly owner: string;
  readonly repo: string;
  readonly fullName: string;
  readonly htmlUrl: string;
  readonly defaultBranch: string;
  readonly description: string | null;
  readonly treeSha: string;
}

export interface RateLimitInfo {
  readonly limit: number | null;
  readonly remaining: number | null;
  readonly resetAt: string | null;
  readonly retryAfterSeconds?: number;
}

export interface ScanStats {
  readonly totalEntries: number;
  readonly fileCount: number;
  readonly directoryCount: number;
  readonly submoduleCount: number;
  readonly analyzedAt: string;
  readonly durationMs: number;
}

export interface CompatibilityReport {
  readonly schemaVersion: '1.0.0';
  readonly tool: 'CloneCheck';
  readonly repository: RepositoryInfo;
  readonly scanStatus: ScanStatus;
  readonly truncated: boolean;
  readonly truncationWarning: string | null;
  readonly stats: ScanStats;
  readonly rateLimit: RateLimitInfo | null;
  readonly summaries: Readonly<Record<OperatingSystem, OsSummary>>;
  readonly issues: readonly CompatibilityIssue[];
  readonly disclaimer: string;
}

export type ScanStage =
  | 'idle'
  | 'validating'
  | 'fetching-metadata'
  | 'fetching-tree'
  | 'analyzing'
  | 'complete'
  | 'error';

export type ScanErrorCode =
  | 'INVALID_URL'
  | 'NOT_FOUND_OR_PRIVATE'
  | 'RATE_LIMITED'
  | 'EMPTY_REPOSITORY'
  | 'NETWORK_ERROR'
  | 'API_ERROR'
  | 'ABORTED';

export interface ScanErrorOptions {
  readonly statusCode?: number;
  readonly rateLimit?: RateLimitInfo;
  readonly details?: string;
}

export class ScanError extends Error {
  readonly code: ScanErrorCode;
  readonly statusCode: number | undefined;
  readonly rateLimit: RateLimitInfo | undefined;
  readonly details: string | undefined;

  constructor(code: ScanErrorCode, message: string, options?: ScanErrorOptions) {
    super(message);
    this.name = 'ScanError';
    this.code = code;
    this.statusCode = options?.statusCode;
    this.rateLimit = options?.rateLimit;
    this.details = options?.details;
  }
}

export interface ParsedRepoUrl {
  readonly owner: string;
  readonly repo: string;
  readonly canonicalUrl: string;
  readonly note: string | null;
}
