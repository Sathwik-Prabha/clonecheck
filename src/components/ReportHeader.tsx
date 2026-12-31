import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, GitBranch } from 'lucide-react';
import {
  buildReportFilename,
  CompatibilityReport,
  exportReportToJson,
  exportReportToMarkdown,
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
  URL.revokeObjectURL(url);
}

export function ReportHeader({ report }: ReportHeaderProps) {
  const [copiedFormat, setCopiedFormat] = useState<'md' | null>(null);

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
      setCopiedFormat('md');
      window.setTimeout(() => setCopiedFormat(null), 2000);
    } catch {
      // Fallback: download if clipboard API is unavailable
      handleDownloadMarkdown();
    }
  };

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={report.repository.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-base font-semibold text-zinc-900 hover:underline dark:text-zinc-100"
            >
              <span className="truncate">{report.repository.fullName}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            </a>

            <span className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              <GitBranch className="h-3 w-3" aria-hidden="true" />
              {report.repository.defaultBranch}
            </span>

            <span
              className={`rounded border px-2 py-0.5 text-xs font-medium ${
                report.scanStatus === 'complete'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-300'
              }`}
            >
              {report.scanStatus === 'complete' ? 'Complete scan' : 'Partial scan (truncated)'}
            </span>
          </div>

          {report.repository.description && (
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              {report.repository.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
            <span>{report.stats.fileCount.toLocaleString()} files</span>
            <span>{report.stats.directoryCount.toLocaleString()} directories</span>
            {report.stats.submoduleCount > 0 && (
              <span>{report.stats.submoduleCount.toLocaleString()} submodules</span>
            )}
            <span>{report.issues.length.toLocaleString()} findings</span>
            <span>{report.stats.durationMs} ms</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:focus-visible:outline-zinc-100"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:focus-visible:outline-zinc-100"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Markdown</span>
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:focus-visible:outline-zinc-100"
          >
            {copiedFormat === 'md' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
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
