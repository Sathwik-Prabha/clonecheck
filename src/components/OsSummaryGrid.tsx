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
  iconClass: string;
  Icon: typeof CheckCircle2;
} {
  switch (status) {
    case 'clear':
      return {
        label: 'No path issues',
        badgeClass: 'border-cc-emerald-border bg-cc-emerald-bg text-cc-emerald-ink',
        iconClass: 'text-cc-emerald',
        Icon: CheckCircle2,
      };
    case 'conditional':
      return {
        label: 'Conditional risks',
        badgeClass: 'border-cc-amber-border bg-cc-amber-bg text-cc-amber-ink',
        iconClass: 'text-cc-amber',
        Icon: AlertTriangle,
      };
    case 'incompatible':
      return {
        label: 'Confirmed issues',
        badgeClass: 'border-cc-red-border bg-cc-red-bg text-cc-red-ink',
        iconClass: 'text-cc-red',
        Icon: XCircle,
      };
    case 'incomplete-clear':
      return {
        label: 'Incomplete — unverified',
        badgeClass: 'border-cc-amber-border bg-cc-amber-bg text-cc-amber-ink',
        iconClass: 'text-cc-amber',
        Icon: HelpCircle,
      };
    case 'incomplete-conditional':
      return {
        label: 'Incomplete — risks found',
        badgeClass: 'border-cc-amber-border bg-cc-amber-bg text-cc-amber-ink',
        iconClass: 'text-cc-amber',
        Icon: AlertTriangle,
      };
    case 'incomplete-incompatible':
      return {
        label: 'Incomplete — confirmed issues',
        badgeClass: 'border-cc-red-border bg-cc-red-bg text-cc-red-ink',
        iconClass: 'text-cc-red',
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
          const { label, badgeClass, iconClass, Icon } = getStatusPresentation(summary.status);
          const isSelected = selectedOs === os;

          return (
            <button
              key={os}
              type="button"
              onClick={() => onSelectOs(isSelected ? 'all' : os)}
              aria-pressed={isSelected}
              className={`flex flex-col justify-between rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink ${
                isSelected
                  ? 'border-cc-ink bg-cc-surface-alt'
                  : 'border-cc-border bg-cc-surface hover:border-cc-border-strong'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-cc-ink">{summary.label}</h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${badgeClass}`}
                  >
                    <Icon className={`h-3 w-3 shrink-0 ${iconClass}`} aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-cc-border-subtle py-3">
                  <div>
                    <dt className="text-[11px] text-cc-ink-muted">Confirmed problems</dt>
                    <dd
                      className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${
                        summary.confirmedCount > 0 ? 'text-cc-red-ink' : 'text-cc-ink'
                      }`}
                    >
                      {summary.confirmedCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-cc-ink-muted">Conditional risks</dt>
                    <dd
                      className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${
                        summary.conditionalCount > 0 ? 'text-cc-amber-ink' : 'text-cc-ink'
                      }`}
                    >
                      {summary.conditionalCount}
                    </dd>
                  </div>
                </dl>
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-cc-ink-muted">
                {summary.filesystemNote}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
