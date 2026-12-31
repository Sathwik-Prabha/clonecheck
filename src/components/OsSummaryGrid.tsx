import { AlertTriangle, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { OperatingSystem, OsCompatibilityStatus, OsSummary } from '../engine';

interface OsSummaryGridProps {
  readonly summaries: Readonly<Record<OperatingSystem, OsSummary>>;
  readonly selectedOs: OperatingSystem | 'all';
  readonly onSelectOs: (os: OperatingSystem | 'all') => void;
}

const OS_ORDER: readonly OperatingSystem[] = ['windows', 'macos', 'linux'];

function getStatusPresentation(status: OsCompatibilityStatus): {
  label: string;
  badgeClass: string;
  Icon: typeof CheckCircle2;
} {
  switch (status) {
    case 'clear':
      return {
        label: 'No path issues',
        badgeClass:
          'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300',
        Icon: CheckCircle2,
      };
    case 'conditional':
      return {
        label: 'Conditional risks',
        badgeClass:
          'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-300',
        Icon: AlertTriangle,
      };
    case 'incompatible':
      return {
        label: 'Confirmed issues',
        badgeClass:
          'border-red-200 bg-red-50 text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300',
        Icon: XCircle,
      };
    case 'incomplete-clear':
      return {
        label: 'Incomplete — unverified',
        badgeClass:
          'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-300',
        Icon: HelpCircle,
      };
    case 'incomplete-conditional':
      return {
        label: 'Incomplete — risks found',
        badgeClass:
          'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-300',
        Icon: AlertTriangle,
      };
    case 'incomplete-incompatible':
      return {
        label: 'Incomplete — confirmed issues',
        badgeClass:
          'border-red-200 bg-red-50 text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300',
        Icon: XCircle,
      };
  }
}

export function OsSummaryGrid({ summaries, selectedOs, onSelectOs }: OsSummaryGridProps) {
  return (
    <section aria-label="Operating system compatibility summary">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {OS_ORDER.map((os) => {
          const summary = summaries[os];
          const { label, badgeClass, Icon } = getStatusPresentation(summary.status);
          const isSelected = selectedOs === os;

          return (
            <button
              key={os}
              type="button"
              onClick={() => onSelectOs(isSelected ? 'all' : os)}
              aria-pressed={isSelected}
              className={`flex flex-col justify-between rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 ${
                isSelected
                  ? 'border-zinc-900 bg-zinc-50 dark:border-zinc-300 dark:bg-zinc-900'
                  : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {summary.label}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${badgeClass}`}
                  >
                    <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-2 border-y border-zinc-100 py-3 dark:border-zinc-800/80">
                  <div>
                    <dt className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Confirmed problems
                    </dt>
                    <dd
                      className={`mt-0.5 font-mono text-lg font-semibold ${
                        summary.confirmedCount > 0
                          ? 'text-red-700 dark:text-red-400'
                          : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {summary.confirmedCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Conditional risks
                    </dt>
                    <dd
                      className={`mt-0.5 font-mono text-lg font-semibold ${
                        summary.conditionalCount > 0
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {summary.conditionalCount}
                    </dd>
                  </div>
                </dl>
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                {summary.filesystemNote}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
