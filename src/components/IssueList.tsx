import { useEffect, useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Wrench,
  XCircle,
} from 'lucide-react';
import { CompatibilityIssue, OperatingSystem } from '../engine';

interface IssueListProps {
  readonly issues: readonly CompatibilityIssue[];
  readonly totalIssues: number;
  readonly truncated: boolean;
}

const PAGE_SIZE = 50;
const AUTO_EXPAND_THRESHOLD = 5;

const OS_LABELS: Record<OperatingSystem, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

interface IssueCardProps {
  readonly issue: CompatibilityIssue;
  readonly isExpanded: boolean;
  readonly onToggleExpanded: () => void;
}

function IssueCard({ issue, isExpanded, onToggleExpanded }: IssueCardProps) {
  const [copiedPath, setCopiedPath] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const detailsId = useId();

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const isConfirmed = issue.certainty === 'confirmed';
  const isError = issue.severity === 'error';
  const hasMultiplePaths = Boolean(issue.relatedPaths && issue.relatedPaths.length > 1);
  const copyPayload = hasMultiplePaths && issue.relatedPaths
    ? issue.relatedPaths.join('\n')
    : issue.path;

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(copyPayload);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      setCopiedPath(true);
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedPath(false);
      }, 1500);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <article
      className={`rounded-lg border border-cc-border border-l-4 bg-cc-surface p-4 ${
        isConfirmed ? 'border-l-cc-red' : 'border-l-cc-amber'
      }`}
    >
      {/* Top badge row */}
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${
            isConfirmed
              ? 'border-cc-red-border bg-cc-red-bg text-cc-red-ink'
              : 'border-cc-amber-border bg-cc-amber-bg text-cc-amber-ink'
          }`}
        >
          {isConfirmed ? (
            <XCircle className="h-3 w-3 shrink-0 text-cc-red" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-3 w-3 shrink-0 text-cc-amber" aria-hidden="true" />
          )}
          <span>{isConfirmed ? 'Confirmed problem' : 'Conditional risk'}</span>
        </span>

        <span
          className={`rounded border px-1.5 py-0.5 font-mono text-[11px] uppercase ${
            isError
              ? 'border-cc-border-strong bg-cc-surface-alt font-semibold text-cc-ink'
              : 'border-cc-border bg-cc-surface-alt text-cc-ink-secondary'
          }`}
        >
          {issue.severity}
        </span>

        <span className="text-xs font-medium text-cc-ink-muted">{issue.ruleName}</span>

        <div className="ml-auto flex flex-wrap items-center gap-1">
          {issue.platforms.map((os) => (
            <span
              key={os}
              className="rounded border border-cc-border bg-cc-surface-alt px-2 py-0.5 text-[11px] font-medium text-cc-ink-secondary"
            >
              {OS_LABELS[os]}
            </span>
          ))}
        </div>
      </div>

      {/* Summary */}
      <h4 className="mt-2.5 text-sm font-semibold text-cc-ink">{issue.summary}</h4>

      {/* Path display */}
      <div className="mt-2 flex items-start justify-between gap-2 rounded-md border border-cc-border bg-cc-surface-alt px-3 py-2">
        <div className="min-w-0 flex-1 space-y-1">
          {hasMultiplePaths && issue.relatedPaths ? (
            <ul className="space-y-1">
              {issue.relatedPaths.map((p) => (
                <li key={p} className="break-all font-mono text-xs text-cc-ink">
                  {p}
                </li>
              ))}
            </ul>
          ) : (
            <code className="block break-all font-mono text-xs text-cc-ink">{issue.path}</code>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopyPath}
          aria-label={
            hasMultiplePaths
              ? `Copy ${issue.relatedPaths?.length ?? 2} colliding paths`
              : `Copy path ${issue.path}`
          }
          title={hasMultiplePaths ? 'Copy all colliding paths' : 'Copy path'}
          className="shrink-0 rounded p-1 text-cc-ink-muted transition-colors hover:bg-cc-surface hover:text-cc-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cc-ink"
        >
          {copiedPath ? (
            <Check className="h-3.5 w-3.5 text-cc-emerald" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Recommended fix */}
      <div className="mt-3 flex items-start gap-2 rounded-md border border-cc-border-subtle bg-cc-surface-alt/60 px-3 py-2 text-xs text-cc-ink-secondary">
        <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cc-ink-muted" aria-hidden="true" />
        <div className="min-w-0 leading-relaxed">
          <span className="font-semibold text-cc-ink">Suggested fix: </span>
          <span>{issue.suggestedFix}</span>
        </div>
      </div>

      {/* Expandable technical explanation & rule details */}
      <div className="mt-2.5 border-t border-cc-border-subtle pt-2">
        <button
          type="button"
          onClick={onToggleExpanded}
          aria-expanded={isExpanded}
          aria-controls={detailsId}
          className="inline-flex items-center gap-1.5 rounded py-0.5 text-xs font-medium text-cc-ink-secondary transition-colors hover:text-cc-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink"
        >
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-cc-ink-muted" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-cc-ink-muted" aria-hidden="true" />
          )}
          <span>Technical explanation &amp; rule details</span>
        </button>

        {isExpanded && (
          <div
            id={detailsId}
            className="mt-2 space-y-2.5 rounded-md border border-cc-border-subtle bg-cc-surface-alt/50 p-3 text-xs"
          >
            <p className="leading-relaxed text-cc-ink-secondary">{issue.explanation}</p>
            <dl className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-cc-border-subtle pt-2 font-mono text-[11px] text-cc-ink-muted">
              <div className="flex items-center gap-1.5">
                <dt className="font-sans font-medium text-cc-ink-muted">Rule ID:</dt>
                <dd className="rounded border border-cc-border bg-cc-surface px-1.5 py-0.5 text-cc-ink">
                  {issue.ruleId}
                </dd>
              </div>
              {issue.segment !== undefined && issue.segment.length > 0 && (
                <div className="flex min-w-0 items-center gap-1.5">
                  <dt className="shrink-0 font-sans font-medium text-cc-ink-muted">
                    Offending segment:
                  </dt>
                  <dd className="break-all rounded border border-cc-border bg-cc-surface px-1.5 py-0.5 text-cc-ink">
                    {issue.segment}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>
    </article>
  );
}

export function IssueList({ issues, totalIssues, truncated }: IssueListProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [bulkExpanded, setBulkExpanded] = useState<boolean | null>(null);
  const [overrides, setOverrides] = useState<Readonly<Record<string, boolean>>>({});

  if (totalIssues === 0) {
    return (
      <section className="rounded-lg border border-cc-border bg-cc-surface p-8 text-center">
        {truncated ? (
          <>
            <AlertTriangle
              className="mx-auto h-7 w-7 text-cc-amber"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-sm font-semibold text-cc-ink">
              No issues found in scanned entries — but scan is incomplete
            </h3>
            <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-cc-ink-muted">
              GitHub truncated this repository&apos;s recursive Git tree, so omitted paths could
              not be verified for Windows, macOS, or Linux compatibility.
            </p>
          </>
        ) : (
          <>
            <CheckCircle2
              className="mx-auto h-7 w-7 text-cc-emerald"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-sm font-semibold text-cc-ink">
              No path compatibility issues detected
            </h3>
            <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-cc-ink-muted">
              All inspected file and directory paths passed Windows, macOS, and Linux naming,
              case-collision, path-length, and Unicode normalization checks.
            </p>
          </>
        )}
      </section>
    );
  }

  if (issues.length === 0) {
    return (
      <section className="rounded-lg border border-cc-border bg-cc-surface p-8 text-center">
        <p className="text-sm font-medium text-cc-ink">No issues match the current filters.</p>
        <p className="mt-1 text-xs text-cc-ink-muted">
          Adjust the operating system, certainty, rule, or path filter to see{' '}
          {totalIssues === 1 ? 'the 1 finding' : `all ${totalIssues.toLocaleString()} findings`}.
        </p>
      </section>
    );
  }

  const displayed = issues.slice(0, visibleCount);
  const remaining = issues.length - displayed.length;
  const defaultExpanded = bulkExpanded ?? issues.length <= AUTO_EXPAND_THRESHOLD;

  const isCardExpanded = (id: string) => overrides[id] ?? defaultExpanded;
  const allExpanded = displayed.every((issue) => isCardExpanded(issue.id));
  const anyExpanded = displayed.some((issue) => isCardExpanded(issue.id));

  const handleExpandAll = () => {
    setBulkExpanded(true);
    setOverrides({});
  };

  const handleCollapseAll = () => {
    setBulkExpanded(false);
    setOverrides({});
  };

  const handleToggleCard = (id: string) => {
    setOverrides((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? defaultExpanded),
    }));
  };

  return (
    <section aria-label="Detected compatibility issues" className="space-y-3">
      {/* Issue list toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <p className="font-mono text-xs tabular-nums text-cc-ink-muted">
          Displaying {displayed.length.toLocaleString()} of {issues.length.toLocaleString()}{' '}
          matching finding{issues.length === 1 ? '' : 's'}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleExpandAll}
            disabled={allExpanded}
            className="inline-flex items-center gap-1 rounded-md border border-cc-border bg-cc-surface px-2.5 py-1 text-xs font-medium text-cc-ink-secondary transition-colors hover:border-cc-border-strong hover:text-cc-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronsUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Expand all</span>
          </button>
          <button
            type="button"
            onClick={handleCollapseAll}
            disabled={!anyExpanded}
            className="inline-flex items-center gap-1 rounded-md border border-cc-border bg-cc-surface px-2.5 py-1 text-xs font-medium text-cc-ink-secondary transition-colors hover:border-cc-border-strong hover:text-cc-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronsDownUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Collapse all</span>
          </button>
        </div>
      </div>

      {displayed.map((issue) => (
        <IssueCard
          key={issue.id}
          issue={issue}
          isExpanded={isCardExpanded(issue.id)}
          onToggleExpanded={() => handleToggleCard(issue.id)}
        />
      ))}

      {remaining > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="rounded-md border border-cc-border-strong bg-cc-surface px-4 py-2 text-xs font-medium text-cc-ink transition-colors hover:bg-cc-surface-alt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink"
          >
            Show {Math.min(PAGE_SIZE, remaining)} more ({remaining} remaining)
          </button>
          <button
            type="button"
            onClick={() => setVisibleCount(issues.length)}
            className="rounded-md px-3 py-2 text-xs font-medium text-cc-ink-secondary transition-colors hover:text-cc-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink"
          >
            Show all
          </button>
        </div>
      )}
    </section>
  );
}
