import { Filter, RotateCcw, Search } from 'lucide-react';
import {
  DEFAULT_RULES,
  IssueCertainty,
  OperatingSystem,
  RuleId,
} from '../engine';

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
  { value: 'all', label: 'All types' },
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
    <div className="space-y-3 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
          <Filter className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          <span>
            Showing <span className="font-mono font-semibold">{filteredCount}</span> of{' '}
            <span className="font-mono font-semibold">{totalIssues}</span> issue
            {totalIssues === 1 ? '' : 's'}
          </span>
        </div>

        {isFiltered && (
          <button
            type="button"
            onClick={() =>
              onChange({ os: 'all', certainty: 'all', ruleId: 'all', query: '' })
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset filters</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* OS segmented control */}
        <div className="lg:col-span-4">
          <span className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Operating system
          </span>
          <div
            role="group"
            aria-label="Filter by operating system"
            className="grid grid-cols-4 rounded-md border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
          >
            {OS_OPTIONS.map((option) => {
              const active = filters.os === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ ...filters, os: option.value })}
                  className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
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
          <span className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Certainty
          </span>
          <div
            role="group"
            aria-label="Filter by issue certainty"
            className="grid grid-cols-3 rounded-md border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
          >
            {CERTAINTY_OPTIONS.map((option) => {
              const active = filters.certainty === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ ...filters, certainty: option.value })}
                  className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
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
            className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400"
          >
            Rule
          </label>
          <select
            id="rule-filter-select"
            value={filters.ruleId}
            onChange={(e) =>
              onChange({ ...filters, ruleId: e.target.value as RuleId | 'all' })
            }
            className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-300"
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
            className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400"
          >
            Filter by path
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              id="path-filter-input"
              type="search"
              placeholder="src/..."
              value={filters.query}
              onChange={(e) => onChange({ ...filters, query: e.target.value })}
              className="w-full rounded-md border border-zinc-200 bg-white py-1.5 pr-2.5 pl-8 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
