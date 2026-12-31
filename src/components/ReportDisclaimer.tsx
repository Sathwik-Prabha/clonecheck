import { Info } from 'lucide-react';

interface ReportDisclaimerProps {
  readonly disclaimer: string;
}

export function ReportDisclaimer({ disclaimer }: ReportDisclaimerProps) {
  return (
    <aside
      aria-label="Scope and limitations"
      className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40"
    >
      <div className="flex items-start gap-2.5">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400"
          aria-hidden="true"
        />
        <div className="space-y-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          <p className="font-semibold text-zinc-800 dark:text-zinc-200">
            Scope &amp; Filesystem Caveats
          </p>
          <p>{disclaimer}</p>
        </div>
      </div>
    </aside>
  );
}
