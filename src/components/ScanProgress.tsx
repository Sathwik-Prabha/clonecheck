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
      className="rounded-lg border border-cc-border bg-cc-surface p-4 sm:p-5"
    >
      <div className="flex items-center gap-2.5 text-sm font-medium text-cc-ink">
        <Loader2
          className="h-4 w-4 shrink-0 animate-spin text-cc-ink-secondary motion-reduce:animate-none"
          aria-hidden="true"
        />
        <span className="min-w-0 break-words">{message || 'Scanning repository…'}</span>
      </div>

      {note && <p className="mt-1.5 text-xs text-cc-ink-muted">{note}</p>}

      <ol className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, index) => {
          const isDone = currentIndex > index;
          const isActive = currentIndex === index;

          return (
            <li
              key={step.id}
              aria-current={isActive ? 'step' : undefined}
              className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                isDone
                  ? 'border-cc-emerald-border bg-cc-emerald-bg text-cc-emerald-ink'
                  : isActive
                    ? 'border-cc-ink bg-cc-surface-alt font-medium text-cc-ink'
                    : 'border-cc-border-subtle bg-cc-surface-alt/50 text-cc-ink-muted'
              }`}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                {isDone ? (
                  <Check className="h-3.5 w-3.5 text-cc-emerald" aria-hidden="true" />
                ) : (
                  <span className="font-mono text-[11px] tabular-nums">{index + 1}</span>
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
