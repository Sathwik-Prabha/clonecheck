import { AlertTriangle } from 'lucide-react';

interface TruncationBannerProps {
  readonly warning: string;
  readonly analyzedEntries: number;
}

export function TruncationBanner({ warning, analyzedEntries }: TruncationBannerProps) {
  return (
    <section
      role="alert"
      className="rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-amber-950 dark:text-amber-200">
              Incomplete Scan — Truncated Repository Tree
            </h3>
            <span className="rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
              {analyzedEntries.toLocaleString()} entries inspected
            </span>
          </div>
          <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200/90">
            {warning}
          </p>
        </div>
      </div>
    </section>
  );
}
