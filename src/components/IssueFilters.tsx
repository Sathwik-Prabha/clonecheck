import { Filter, RotateCcw, Search } from 'lucide-react';
import { DEFAULT_RULES, IssueCertainty, OperatingSystem, RuleId } from '../engine';

export interface IssueFilterState {
  readonly os: OperatingSystem | 'all';
  readonly certainty: IssueCertainty | 'all';
  readonly ruleId: RuleId | 'all';
  readonly query: string;
}

interface IssueFiltersProps {
  readonly filters: IssueFilterState;
  readonly onChange: (next: IssueFilterState) => void;
  readonly totalIssues: number;
  readonly filteredCount: number;
  readonly ruleCounts: Readonly<Partial<Record<RuleId, number>>>;
}

const OS_OPTIONS: readonly { value: OperatingSystem | 'all'; label: string }[] = [
  { value: 'all', label: 'All OS' },
  { value: 'windows', label: 'Windows' },
  { value: 'macos', label: 'macOS' },
  { value: 'linux', label: 'Linux' },
];

const CERTAINTY_OPTIONS: readonly { value: IssueCertainty | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'conditional', label: 'Conditional' },
];

export function IssueFilters({
  filters,
  onChange,
  totalIssues,
  filteredCount,
  ruleCounts,
}: IssueFiltersProps) {
  const isFiltered =
    filters.os !== 'all' ||
    filters.certainty !== 'all' ||
    filters.ruleId !== 'all' ||
    filters.query.trim().length > 0;

  return (
    <div className="space-y-3 rounded-lg border border-cc-border bg-cc-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-cc-ink-secondary">
          <Filter className="h-3.5 w-3.5 text-cc-ink-muted" aria-hidden="true" />
          <span>
            Showing{' '}
            <span className="font-mono font-semibold tabular-nums text-cc-ink">
              {filteredCount}
            </span>{' '}
            of{' '}
            <span className="font-mono font-semibold tabular-nums text-cc-ink">
              {totalIssues}
            </span>{' '}
            issue{totalIssues === 1 ? '' : 's'}
          </span>
        </div>

        {isFiltered && (
          <button
            type="button"
            onClick={() => onChange({ os: 'all', certainty: 'all', ruleId: 'all', query: '' })}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-cc-ink-secondary transition-colors hover:bg-cc-surface-alt hover:text-cc-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset filters</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* OS segmented control */}
        <div className="lg:col-span-4">
          <span className="mb-1 block text-[11px] font-medium text-cc-ink-muted">
            Operating system
          </span>
          <div
            role="group"
            aria-label="Filter by operating system"
            className="grid grid-cols-4 rounded-md border border-cc-border bg-cc-surface-alt p-0.5"
          >
            {OS_OPTIONS.map((option) => {
              const active = filters.os === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ ...filters, os: option.value })}
                  className={`truncate rounded px-1.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cc-ink ${
                    active
                      ? 'border border-cc-border bg-cc-surface text-cc-ink'
                      : 'border border-transparent text-cc-ink-secondary hover:text-cc-ink'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Certainty segmented control */}
        <div className="lg:col-span-3">
          <span className="mb-1 block text-[11px] font-medium text-cc-ink-muted">Certainty</span>
          <div
            role="group"
            aria-label="Filter by issue certainty"
            className="grid grid-cols-[auto_1fr_1fr] rounded-md border border-cc-border bg-cc-surface-alt p-0.5"
          >
            {CERTAINTY_OPTIONS.map((option) => {
              const active = filters.certainty === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ ...filters, certainty: option.value })}
                  className={`truncate rounded px-1.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cc-ink ${
                    active
                      ? 'border border-cc-border bg-cc-surface text-cc-ink'
                      : 'border border-transparent text-cc-ink-secondary hover:text-cc-ink'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Rule select */}
        <div className="lg:col-span-2">
          <label
            htmlFor="rule-filter-select"
            className="mb-1 block text-[11px] font-medium text-cc-ink-muted"
          >
            Rule
          </label>
          <select
            id="rule-filter-select"
            value={filters.ruleId}
            onChange={(e) => onChange({ ...filters, ruleId: e.target.value as RuleId | 'all' })}
            className="w-full rounded-md border border-cc-border bg-cc-surface px-2.5 py-1.5 text-xs text-cc-ink focus:border-cc-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cc-ink dark:bg-cc-surface-alt"
          >
            <option value="all">All rules</option>
            {DEFAULT_RULES.map((rule) => {
              const count = ruleCounts[rule.id] ?? 0;
              return (
                <option key={rule.id} value={rule.id}>
                  {rule.name} ({count})
                </option>
              );
            })}
          </select>
        </div>

        {/* Path search */}
        <div className="lg:col-span-3">
          <label
            htmlFor="path-filter-input"
            className="mb-1 block text-[11px] font-medium text-cc-ink-muted"
          >
            Filter by path
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-cc-ink-muted"
              aria-hidden="true"
            />
            <input
              id="path-filter-input"
              type="search"
              placeholder="src/..."
              value={filters.query}
              onChange={(e) => onChange({ ...filters, query: e.target.value })}
              className="w-full rounded-md border border-cc-border bg-cc-surface py-1.5 pr-2.5 pl-8 font-mono text-xs text-cc-ink placeholder:text-cc-ink-muted focus:border-cc-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cc-ink dark:bg-cc-surface-alt"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
