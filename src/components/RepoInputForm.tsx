import { FormEvent } from 'react';
import { Search, X } from 'lucide-react';

interface RepoInputFormProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onSubmit: (url: string) => void;
  readonly onCancel: () => void;
  readonly isScanning: boolean;
}

const SAMPLE_REPOS = [
  { label: 'vitejs/vite', url: 'https://github.com/vitejs/vite' },
  { label: 'octocat/Hello-World', url: 'https://github.com/octocat/Hello-World' },
  { label: 'torvalds/linux', url: 'https://github.com/torvalds/linux' },
] as const;

export function RepoInputForm({
  value,
  onChange,
  onSubmit,
  onCancel,
  isScanning,
}: RepoInputFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isScanning) {
      onSubmit(value);
    }
  };

  return (
    <section
      aria-labelledby="repo-form-heading"
      className="rounded-lg border border-cc-border bg-cc-surface p-4 sm:p-5"
    >
      <div className="mb-3.5">
        <h2 id="repo-form-heading" className="text-sm font-semibold text-cc-ink">
          Analyze a public GitHub repository
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-cc-ink-muted">
          Inspects the default branch Git tree via the public GitHub REST API without downloading
          file contents, cloning, or executing code.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row" noValidate>
        <div className="relative min-w-0 flex-1">
          <label htmlFor="github-repo-url" className="sr-only">
            Public GitHub repository URL
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-cc-ink-muted"
            aria-hidden="true"
          />
          <input
            id="github-repo-url"
            name="repositoryUrl"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://github.com/owner/repository"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={isScanning}
            className="w-full rounded-md border border-cc-border-strong bg-cc-surface py-2 pr-9 pl-9 font-mono text-sm text-cc-ink placeholder:text-cc-ink-muted focus:border-cc-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cc-ink disabled:cursor-not-allowed disabled:opacity-60 dark:bg-cc-surface-alt"
          />
          {value.length > 0 && !isScanning && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Clear repository URL"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-cc-ink-muted transition-colors hover:bg-cc-surface-alt hover:text-cc-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cc-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {isScanning ? (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex shrink-0 items-center justify-center rounded-md border border-cc-border-strong bg-cc-surface px-4 py-2 text-sm font-medium text-cc-ink transition-colors hover:bg-cc-surface-alt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink"
          >
            Cancel
          </button>
        ) : (
          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#111318] px-5 py-2 text-sm font-medium text-[#F7F7F2] transition-colors hover:bg-[#1D212B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink dark:bg-[#F7F7F2] dark:text-[#111318] dark:hover:bg-[#E6E6DE]"
          >
            Scan Repository
          </button>
        )}
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-cc-ink-muted">
        <span className="font-medium text-cc-ink-secondary">Public examples:</span>
        {SAMPLE_REPOS.map((sample) => (
          <button
            key={sample.label}
            type="button"
            disabled={isScanning}
            onClick={() => {
              onChange(sample.url);
              onSubmit(sample.url);
            }}
            className="rounded border border-cc-border bg-cc-surface-alt px-2 py-0.5 font-mono text-[11px] text-cc-ink-secondary transition-colors hover:border-cc-border-strong hover:text-cc-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cc-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sample.label}
          </button>
        ))}
      </div>
    </section>
  );
}
