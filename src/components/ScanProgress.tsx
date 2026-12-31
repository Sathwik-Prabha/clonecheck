import { Check, Loader2 } from 'lucide-react';
import { ScanStage } from '../engine';

interface ScanProgressProps {
  readonly stage: ScanStage;
  readonly message: string;
  readonly note: string | null;
}

const STEPS: readonly { id: Exclude<ScanStage, 'idle' | 'complete' | 'error'>; label: string }[] = [
  { id: 'validating', label: 'Validate URL' },
  { id: 'fetching-metadata', label: 'Fetch default branch' },
  { id: 'fetching-tree', label: 'Retrieve Git tree' },
  { id: 'analyzing', label: 'Analyze paths' },
];

const STAGE_ORDER: Record<ScanStage, number> = {
  idle: -1,
  validating: 0,
  'fetching-metadata': 1,
  'fetching-tree': 2,
  analyzing: 3,
  complete: 4,
  error: -1,
};

export function ScanProgress({ stage, message, note }: ScanProgressProps) {
  const currentIndex = STAGE_ORDER[stage];

  return (
    <section
      aria-live="polite"
      aria-label="Scan progress"
      className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/60"
    >
      <div className="flex items-center gap-2.5 text-sm font-medium text-zinc-900 dark:text-zinc-100">
        <Loader2 className="h-4 w-4 animate-spin text-zinc-600 dark:text-zinc-300" aria-hidden="true" />
        <span>{message || 'Scanning repository…'}</span>
      </div>

      {note && (
        <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{note}</p>
      )}

      <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((step, index) => {
          const isDone = currentIndex > index;
          const isActive = currentIndex === index;

          return (
            <li
              key={step.id}
              className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                isDone
                  ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                  : isActive
                    ? 'border-zinc-400 bg-zinc-50 font-medium text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100'
                    : 'border-zinc-200 bg-zinc-50/40 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-500'
              }`}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                {isDone ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <span className="font-mono text-[11px]">{index + 1}</span>
                )}
              </span>
              <span className="truncate">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
