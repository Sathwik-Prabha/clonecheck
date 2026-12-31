import { useMemo, useState } from 'react';
import { Ban } from 'lucide-react';
import { DEFAULT_RULES, RuleId } from './engine';
import { ErrorBanner } from './components/ErrorBanner';
import { Header } from './components/Header';
import { IssueFilters, IssueFilterState } from './components/IssueFilters';
import { IssueList } from './components/IssueList';
import { OsSummaryGrid } from './components/OsSummaryGrid';
import { RepoInputForm } from './components/RepoInputForm';
import { ReportDisclaimer } from './components/ReportDisclaimer';
import { ReportHeader } from './components/ReportHeader';
import { ScanProgress } from './components/ScanProgress';
import { TruncationBanner } from './components/TruncationBanner';
import { useScanner } from './hooks/useScanner';
import { useTheme } from './hooks/useTheme';

const DEFAULT_FILTERS: IssueFilterState = {
  os: 'all',
  certainty: 'all',
  ruleId: 'all',
  query: '',
};

export function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    stage,
    progressMessage,
    urlNote,
    report,
    error,
    rateLimit,
    cancelledNotice,
    isScanning,
    scan,
    cancel,
  } = useScanner();

  const [repoInput, setRepoInput] = useState('');
  const [filters, setFilters] = useState<IssueFilterState>(DEFAULT_FILTERS);

  const handleScan = (url: string) => {
    setFilters(DEFAULT_FILTERS);
    void scan(url);
  };

  const ruleCounts = useMemo(() => {
    const counts: Partial<Record<RuleId, number>> = {};
    if (!report) return counts;
    for (const issue of report.issues) {
      counts[issue.ruleId] = (counts[issue.ruleId] ?? 0) + 1;
    }
    return counts;
  }, [report]);

  const filteredIssues = useMemo(() => {
    if (!report) return [];
    const normalizedQuery = filters.query.trim().toLowerCase();

    return report.issues.filter((issue) => {
      if (filters.os !== 'all' && !issue.platforms.includes(filters.os)) {
        return false;
      }
      if (filters.certainty !== 'all' && issue.certainty !== filters.certainty) {
        return false;
      }
      if (filters.ruleId !== 'all' && issue.ruleId !== filters.ruleId) {
        return false;
      }
      if (normalizedQuery.length > 0) {
        const matchPrimary = issue.path.toLowerCase().includes(normalizedQuery);
        const matchRelated =
          issue.relatedPaths?.some((p) => p.toLowerCase().includes(normalizedQuery)) ?? false;
        const matchSummary = issue.summary.toLowerCase().includes(normalizedQuery);
        if (!matchPrimary && !matchRelated && !matchSummary) {
          return false;
        }
      }
      return true;
    });
  }, [report, filters]);

  return (
    <div className="flex min-h-screen flex-col bg-cc-canvas text-cc-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:block focus:w-full focus:border-b focus:border-cc-border focus:bg-cc-surface focus:px-4 focus:py-2.5 focus:text-xs focus:font-semibold focus:text-cc-ink focus:outline-2 focus:-outline-offset-2 focus:outline-cc-ink sm:focus:px-6"
      >
        Skip to main content
      </a>

      <Header theme={theme} onToggleTheme={toggleTheme} rateLimit={rateLimit} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 focus:outline-none sm:px-6 sm:py-8"
      >
        <RepoInputForm
          value={repoInput}
          onChange={setRepoInput}
          onSubmit={handleScan}
          onCancel={cancel}
          isScanning={isScanning}
          hasInvalidUrlError={!isScanning && error?.code === 'INVALID_URL'}
          errorBannerId="scan-error-banner"
        />

        {isScanning && <ScanProgress stage={stage} message={progressMessage} note={urlNote} />}

        {cancelledNotice && !isScanning && !error && (
          <section
            role="status"
            aria-live="polite"
            className="rounded-lg border border-cc-border bg-cc-surface px-4 py-3 text-sm text-cc-ink-secondary"
          >
            <div className="flex items-center gap-2.5">
              <Ban className="h-4 w-4 shrink-0 text-cc-ink-muted" aria-hidden="true" />
              <span>{cancelledNotice}</span>
            </div>
          </section>
        )}

        {error && !isScanning && <ErrorBanner id="scan-error-banner" error={error} />}

        {report && !isScanning && (
          <div className="space-y-5">
            <ReportHeader report={report} />

            {report.truncated && report.truncationWarning && (
              <TruncationBanner
                warning={report.truncationWarning}
                analyzedEntries={report.stats.totalEntries}
              />
            )}

            <OsSummaryGrid
              summaries={report.summaries}
              selectedOs={filters.os}
              onSelectOs={(os) => setFilters((prev) => ({ ...prev, os }))}
            />

            {report.issues.length > 0 && (
              <IssueFilters
                filters={filters}
                onChange={setFilters}
                totalIssues={report.issues.length}
                filteredCount={filteredIssues.length}
                ruleCounts={ruleCounts}
              />
            )}

            <IssueList
              key={`${report.repository.fullName}:${report.stats.analyzedAt}`}
              issues={filteredIssues}
              totalIssues={report.issues.length}
              truncated={report.truncated}
            />

            <ReportDisclaimer disclaimer={report.disclaimer} />
          </div>
        )}

        {!report && !isScanning && !error && (
          <section
            aria-label="What CloneCheck inspects"
            className="rounded-lg border border-cc-border bg-cc-surface p-4 sm:p-5"
          >
            <h2 className="text-xs font-semibold tracking-wide text-cc-ink-muted uppercase">
              Compatibility checks performed
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {DEFAULT_RULES.map((rule) => (
                <div
                  key={rule.id}
                  className="rounded-md border border-cc-border-subtle bg-cc-surface-alt/70 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xs font-semibold text-cc-ink">{rule.name}</h3>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-cc-ink-secondary">
                    {rule.description}
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-cc-ink-muted">{rule.id}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-cc-border bg-cc-surface py-4">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-2 px-4 text-xs text-cc-ink-muted sm:flex-row sm:items-center sm:px-6">
          <p>
            CloneCheck — MIT Licensed. Client-side static tool using the public GitHub REST API.
          </p>
          <p className="font-mono text-[11px]">No file downloads · No credentials · No telemetry</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
