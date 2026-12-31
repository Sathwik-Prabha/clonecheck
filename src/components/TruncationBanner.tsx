import { AlertTriangle } from 'lucide-react';

interface TruncationBannerProps {
  readonly warning: string;
  readonly analyzedEntries: number;
}

export function TruncationBanner({ warning, analyzedEntries }: TruncationBannerProps) {
  return (
    <section
      role="alert"
      className="rounded-lg border border-cc-amber-border bg-cc-amber-bg p-4"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-cc-amber"
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-cc-amber-ink">
              Incomplete Scan — Truncated Repository Tree
            </h3>
            <span className="rounded border border-cc-amber-border bg-cc-surface/70 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-cc-amber-ink">
              {analyzedEntries.toLocaleString()}{' '}
              {analyzedEntries === 1 ? 'entry' : 'entries'} inspected
            </span>
          </div>
          <p className="text-xs leading-relaxed text-cc-amber-ink">{warning}</p>
        </div>
      </div>
    </section>
  );
}
