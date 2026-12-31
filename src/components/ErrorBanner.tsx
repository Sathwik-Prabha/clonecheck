import { AlertCircle, Clock, Lock, WifiOff } from 'lucide-react';
import { ScanError } from '../engine';

interface ErrorBannerProps {
  readonly error: ScanError;
  readonly id?: string;
}

function getErrorHeading(code: ScanError['code']): string {
  switch (code) {
    case 'INVALID_URL':
      return 'Invalid GitHub Repository URL';
    case 'NOT_FOUND_OR_PRIVATE':
      return 'Repository Not Found or Private';
    case 'RATE_LIMITED':
      return 'GitHub API Rate Limit Exceeded';
    case 'EMPTY_REPOSITORY':
      return 'Empty Repository';
    case 'NETWORK_ERROR':
      return 'Network Request Failed';
    case 'API_ERROR':
      return 'GitHub API Error';
    case 'ABORTED':
      return 'Scan Cancelled';
  }
}

function ErrorIcon({ code }: { readonly code: ScanError['code'] }) {
  switch (code) {
    case 'NOT_FOUND_OR_PRIVATE':
      return <Lock className="mt-0.5 h-4 w-4 shrink-0 text-cc-red" aria-hidden="true" />;
    case 'RATE_LIMITED':
      return <Clock className="mt-0.5 h-4 w-4 shrink-0 text-cc-amber" aria-hidden="true" />;
    case 'NETWORK_ERROR':
      return <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-cc-red" aria-hidden="true" />;
    default:
      return <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-cc-red" aria-hidden="true" />;
  }
}

export function ErrorBanner({ error, id }: ErrorBannerProps) {
  const isRateLimit = error.code === 'RATE_LIMITED';
  const resetTimeFormatted = error.rateLimit?.resetAt
    ? new Date(error.rateLimit.resetAt).toLocaleString()
    : null;

  return (
    <section
      id={id}
      role="alert"
      className={`rounded-lg border p-4 ${
        isRateLimit
          ? 'border-cc-amber-border bg-cc-amber-bg'
          : 'border-cc-red-border bg-cc-red-bg'
      }`}
    >
      <div className="flex items-start gap-3">
        <ErrorIcon code={error.code} />
        <div className="min-w-0 flex-1 space-y-1">
          <h3
            className={`text-sm font-semibold ${
              isRateLimit ? 'text-cc-amber-ink' : 'text-cc-red-ink'
            }`}
          >
            {getErrorHeading(error.code)}
          </h3>
          <p
            className={`text-sm leading-relaxed break-words ${
              isRateLimit ? 'text-cc-amber-ink' : 'text-cc-red-ink'
            }`}
          >
            {error.message}
          </p>
          {resetTimeFormatted && (
            <p className="font-mono text-xs text-cc-amber-ink">
              Quota resets: {resetTimeFormatted}
            </p>
          )}
          {error.code === 'NOT_FOUND_OR_PRIVATE' && (
            <p className="text-xs leading-relaxed text-cc-red-ink/90">
              GitHub returns HTTP 404 for both private and nonexistent repositories when queried
              without authentication. CloneCheck does not store or transmit access tokens.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
