import { Info } from 'lucide-react';

interface ReportDisclaimerProps {
  readonly disclaimer: string;
}

export function ReportDisclaimer({ disclaimer }: ReportDisclaimerProps) {
  return (
    <aside
      aria-label="Scope and limitations"
      className="rounded-lg border border-cc-border bg-cc-surface-alt p-4"
    >
      <div className="flex items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cc-ink-muted" aria-hidden="true" />
        <div className="min-w-0 space-y-1 text-xs leading-relaxed text-cc-ink-secondary">
          <p className="font-semibold text-cc-ink">Scope &amp; Filesystem Caveats</p>
          <p>{disclaimer}</p>
        </div>
      </div>
    </aside>
  );
}
