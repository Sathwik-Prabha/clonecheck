import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, ExternalLink, GitBranch } from 'lucide-react';
import {
  buildReportFilename,
  CompatibilityReport,
  exportReportToJson,
  exportReportToMarkdown,
  sanitizeGitHubHtmlUrl,
} from '../engine';

interface ReportHeaderProps {
  readonly report: CompatibilityReport;
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

export function ReportHeader({ report }: ReportHeaderProps) {
  const [copiedFormat, setCopiedFormat] = useState<'md' | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const safeRepoUrl = sanitizeGitHubHtmlUrl(
    report.repository.htmlUrl,
    report.repository.owner,
    report.repository.repo
  );

  const handleDownloadJson = () => {
    triggerDownload(
      exportReportToJson(report),
      buildReportFilename(report, 'json'),
      'application/json;charset=utf-8'
    );
  };

  const handleDownloadMarkdown = () => {
    triggerDownload(
      exportReportToMarkdown(report),
      buildReportFilename(report, 'md'),
      'text/markdown;charset=utf-8'
    );
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(exportReportToMarkdown(report));
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      setCopiedFormat('md');
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedFormat(null);
      }, 2000);
    } catch {
      // Fallback: download if clipboard API is unavailable
      handleDownloadMarkdown();
    }
  };

  return (
    <section className="rounded-lg border border-cc-border bg-cc-surface p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={safeRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 rounded font-mono text-base font-semibold text-cc-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink"
            >
              <span className="truncate">{report.repository.fullName}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-cc-ink-muted" aria-hidden="true" />
            </a>

            <span className="inline-flex items-center gap-1 rounded border border-cc-border bg-cc-surface-alt px-2 py-0.5 font-mono text-xs text-cc-ink-secondary">
              <GitBranch className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="max-w-44 truncate">{report.repository.defaultBranch}</span>
            </span>

            <span
              className={`rounded border px-2 py-0.5 text-xs font-medium ${
                report.scanStatus === 'complete'
                  ? 'border-cc-emerald-border bg-cc-emerald-bg text-cc-emerald-ink'
                  : 'border-cc-amber-border bg-cc-amber-bg text-cc-amber-ink'
              }`}
            >
              {report.scanStatus === 'complete' ? 'Complete scan' : 'Partial scan (truncated)'}
            </span>
          </div>

          {report.repository.description && (
            <p className="text-xs leading-relaxed text-cc-ink-secondary">
              {report.repository.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs tabular-nums text-cc-ink-muted">
            <span>
              {report.stats.fileCount.toLocaleString()}{' '}
              {report.stats.fileCount === 1 ? 'file' : 'files'}
            </span>
            <span>
              {report.stats.directoryCount.toLocaleString()}{' '}
              {report.stats.directoryCount === 1 ? 'directory' : 'directories'}
            </span>
            {report.stats.submoduleCount > 0 && (
              <span>
                {report.stats.submoduleCount.toLocaleString()}{' '}
                {report.stats.submoduleCount === 1 ? 'submodule' : 'submodules'}
              </span>
            )}
            <span>
              {report.issues.length.toLocaleString()}{' '}
              {report.issues.length === 1 ? 'finding' : 'findings'}
            </span>
            <span>{report.stats.durationMs} ms</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-md border border-cc-border bg-cc-surface px-3 py-1.5 text-xs font-medium text-cc-ink-secondary transition-colors hover:border-cc-border-strong hover:bg-cc-surface-alt hover:text-cc-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-cc-border bg-cc-surface px-3 py-1.5 text-xs font-medium text-cc-ink-secondary transition-colors hover:border-cc-border-strong hover:bg-cc-surface-alt hover:text-cc-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Markdown</span>
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-cc-border bg-cc-surface-alt px-3 py-1.5 text-xs font-medium text-cc-ink transition-colors hover:border-cc-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink"
          >
            {copiedFormat === 'md' ? (
              <>
                <Check className="h-3.5 w-3.5 text-cc-emerald" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy MD</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
