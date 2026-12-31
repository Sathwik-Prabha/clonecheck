import { Moon, Sun, Terminal } from 'lucide-react';
import { RateLimitInfo } from '../engine';
import { Theme } from '../hooks/useTheme';

interface HeaderProps {
  readonly theme: Theme;
  readonly onToggleTheme: () => void;
  readonly rateLimit: RateLimitInfo | null;
}

export function Header({ theme, onToggleTheme, rateLimit }: HeaderProps) {
  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-100 dark:border-zinc-700 dark:bg-zinc-800"
            aria-hidden="true"
          >
            <Terminal className="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                CloneCheck
              </h1>
              <span className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                v{__APP_VERSION__}
              </span>
            </div>
            <p className="hidden text-xs text-zinc-500 sm:block dark:text-zinc-400">
              Cross-platform Git repository path compatibility analyzer
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {rateLimit && rateLimit.remaining !== null && rateLimit.limit !== null && (
            <div
              className="hidden items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs text-zinc-600 sm:flex dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
              title={
                rateLimit.resetAt
                  ? `GitHub API quota resets at ${new Date(rateLimit.resetAt).toLocaleTimeString()}`
                  : 'Remaining GitHub API requests'
              }
            >
              <span>API quota:</span>
              <span
                className={
                  rateLimit.remaining <= 5
                    ? 'font-semibold text-amber-600 dark:text-amber-400'
                    : 'font-semibold text-zinc-900 dark:text-zinc-200'
                }
              >
                {rateLimit.remaining}/{rateLimit.limit}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:focus-visible:outline-zinc-100"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
