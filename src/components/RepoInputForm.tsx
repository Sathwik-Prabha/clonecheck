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
      className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/60"
    >
      <div className="mb-3">
        <h2
          id="repo-form-heading"
          className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"
        >
          Analyze a public GitHub repository
        </h2>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Inspects the default branch Git tree via the public GitHub REST API without downloading
          file contents, cloning, or executing code.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row" noValidate>
        <div className="relative flex-1">
          <label htmlFor="github-repo-url" className="sr-only">
            Public GitHub repository URL
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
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
            className="w-full rounded-md border border-zinc-300 bg-white py-2 pr-9 pl-9 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
          />
          {value.length > 0 && !isScanning && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Clear repository URL"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {isScanning ? (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center justify-center rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            Cancel
          </button>
        ) : (
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 dark:focus-visible:outline-zinc-100"
          >
            Scan Repository
          </button>
        )}
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <span>Examples:</span>
        {SAMPLE_REPOS.map((sample) => (
          <button
            key={sample.label}
            type="button"
            disabled={isScanning}
            onClick={() => {
              onChange(sample.url);
              onSubmit(sample.url);
            }}
            className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
          >
            {sample.label}
          </button>
        ))}
      </div>
    </section>
  );
}
