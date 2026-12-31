import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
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

const OS_LABELS: Record<OperatingSystem, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

function IssueCard({ issue }: { readonly issue: CompatibilityIssue }) {
  const [copiedPath, setCopiedPath] = useState(false);
  const isConfirmed = issue.certainty === 'confirmed';
  const isError = issue.severity === 'error';

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(issue.path);
      setCopiedPath(true);
      window.setTimeout(() => setCopiedPath(false), 1500);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <article
      className={`rounded-lg border border-zinc-200 border-l-4 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60 ${
        isConfirmed
          ? 'border-l-red-600 dark:border-l-red-500'
          : isError
            ? 'border-l-amber-600 dark:border-l-amber-500'
            : 'border-l-amber-400 dark:border-l-amber-400/80'
      }`}
    >
      {/* Top badge row */}
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${
            isConfirmed
              ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300'
              : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-300'
          }`}
        >
          {isConfirmed ? (
            <XCircle className="h-3 w-3" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          )}
          <span>{isConfirmed ? 'Confirmed problem' : 'Conditional risk'}</span>
        </span>

        <span
          className={`rounded border px-1.5 py-0.5 font-mono text-[11px] uppercase ${
            isError
              ? 'border-zinc-300 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
              : 'border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
          }`}
        >
          {issue.severity}
        </span>

        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {issue.ruleName}
        </span>

        <div className="ml-auto flex flex-wrap items-center gap-1">
          {issue.platforms.map((os) => (
            <span
              key={os}
              className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {OS_LABELS[os]}
            </span>
          ))}
        </div>
      </div>

      {/* Summary */}
      <h4 className="mt-2.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {issue.summary}
      </h4>

      {/* Path display */}
      <div className="mt-2 flex items-start justify-between gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="min-w-0 flex-1 space-y-1">
          {issue.relatedPaths && issue.relatedPaths.length > 1 ? (
            <ul className="space-y-1">
              {issue.relatedPaths.map((p) => (
                <li
                  key={p}
                  className="break-all font-mono text-xs text-zinc-800 dark:text-zinc-200"
                >
                  {p}
                </li>
              ))}
            </ul>
          ) : (
            <code className="block break-all font-mono text-xs text-zinc-800 dark:text-zinc-200">
              {issue.path}
            </code>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopyPath}
          aria-label={`Copy path ${issue.path}`}
          title="Copy path"
          className="shrink-0 rounded p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
        >
          {copiedPath ? (
            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Explanation */}
      <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
        {issue.explanation}
      </p>

      {/* Suggested fix */}
      <div className="mt-3 flex items-start gap-2 rounded-md border border-zinc-200/80 bg-zinc-50/70 px-3 py-2 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
        <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
        <div>
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">Suggested fix: </span>
          <span>{issue.suggestedFix}</span>
        </div>
      </div>
    </article>
  );
}

export function IssueList({ issues, totalIssues, truncated }: IssueListProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  if (totalIssues === 0) {
    return (
      <section className="rounded-lg border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/60">
        {truncated ? (
          <>
            <AlertTriangle
              className="mx-auto h-7 w-7 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              No issues found in scanned entries — but scan is incomplete
            </h3>
            <p className="mx-auto mt-1 max-w-lg text-xs text-zinc-500 dark:text-zinc-400">
              GitHub truncated this repository&apos;s recursive Git tree, so omitted paths could
              not be verified for Windows, macOS, or Linux compatibility.
            </p>
          </>
        ) : (
          <>
            <CheckCircle2
              className="mx-auto h-7 w-7 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              No path compatibility issues detected
            </h3>
            <p className="mx-auto mt-1 max-w-lg text-xs text-zinc-500 dark:text-zinc-400">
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
      <section className="rounded-lg border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/60">
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          No issues match the current filters.
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Adjust the operating system, certainty, rule, or path filter to see all {totalIssues}{' '}
          findings.
        </p>
      </section>
    );
  }

  const displayed = issues.slice(0, visibleCount);
  const remaining = issues.length - displayed.length;

  return (
    <section aria-label="Detected compatibility issues" className="space-y-3">
      {displayed.map((issue) => (
        <IssueCard key={issue.id} issue={issue} />
      ))}

      {remaining > 0 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Show {Math.min(PAGE_SIZE, remaining)} more ({remaining} remaining)
          </button>
          <button
            type="button"
            onClick={() => setVisibleCount(issues.length)}
            className="rounded-md px-3 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Show all
          </button>
        </div>
      )}
    </section>
  );
}
