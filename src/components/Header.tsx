import { Moon, Sun } from 'lucide-react';
import { RateLimitInfo } from '../engine';
import { Theme } from '../hooks/useTheme';
import { CloneCheckLogo } from './CloneCheckLogo';

interface HeaderProps {
  readonly theme: Theme;
  readonly onToggleTheme: () => void;
  readonly rateLimit: RateLimitInfo | null;
}

export function Header({ theme, onToggleTheme, rateLimit }: HeaderProps) {
  const isQuotaLow =
    rateLimit !== null && rateLimit.remaining !== null && rateLimit.remaining <= 5;

  return (
    <header className="border-b border-cc-border bg-cc-surface">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <CloneCheckLogo className="h-8 w-8 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-cc-ink">
                CloneCheck
              </h1>
              <span className="rounded border border-cc-border bg-cc-surface-alt px-1.5 py-0.5 font-mono text-[11px] font-medium text-cc-ink-muted">
                v{__APP_VERSION__}
              </span>
            </div>
            <p className="hidden truncate text-xs text-cc-ink-muted sm:block">
              Cross-platform Git repository path compatibility analyzer
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {rateLimit && rateLimit.remaining !== null && rateLimit.limit !== null && (
            <div
              className={`hidden items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs tabular-nums sm:flex ${
                isQuotaLow
                  ? 'border-cc-amber-border bg-cc-amber-bg text-cc-amber-ink'
                  : 'border-cc-border bg-cc-surface-alt text-cc-ink-secondary'
              }`}
              title={
                rateLimit.resetAt
                  ? `GitHub API quota resets at ${new Date(rateLimit.resetAt).toLocaleTimeString()}`
                  : 'Remaining GitHub API requests'
              }
            >
              <span>API quota:</span>
              <span
                className={
                  isQuotaLow ? 'font-semibold text-cc-amber-ink' : 'font-semibold text-cc-ink'
                }
              >
                {rateLimit.remaining}/{rateLimit.limit}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded-md border border-cc-border bg-cc-surface px-2.5 py-1.5 text-xs font-medium text-cc-ink-secondary transition-colors hover:border-cc-border-strong hover:bg-cc-surface-alt hover:text-cc-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cc-ink"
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
