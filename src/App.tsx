import { useMemo, useState } from 'react';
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
  const { stage, progressMessage, urlNote, report, error, rateLimit, isScanning, scan, cancel } =
    useScanner();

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
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Header theme={theme} onToggleTheme={toggleTheme} rateLimit={rateLimit} />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <RepoInputForm
          value={repoInput}
          onChange={setRepoInput}
          onSubmit={handleScan}
          onCancel={cancel}
          isScanning={isScanning}
        />

        {isScanning && (
          <ScanProgress stage={stage} message={progressMessage} note={urlNote} />
        )}

        {error && !isScanning && <ErrorBanner error={error} />}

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
            className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/60"
          >
            <h2 className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
              Compatibility checks performed
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {DEFAULT_RULES.map((rule) => (
                <div
                  key={rule.id}
                  className="rounded-md border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/50"
                >
                  <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {rule.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {rule.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white py-4 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-2 px-4 text-xs text-zinc-500 sm:flex-row sm:items-center sm:px-6 dark:text-zinc-400">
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
