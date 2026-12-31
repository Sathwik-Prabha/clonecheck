import { AlertCircle, Clock, Lock, WifiOff } from 'lucide-react';
import { ScanError } from '../engine';

interface ErrorBannerProps {
  readonly error: ScanError;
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
      return <Lock className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />;
    case 'RATE_LIMITED':
      return <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />;
    case 'NETWORK_ERROR':
      return <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />;
    default:
      return <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />;
  }
}

export function ErrorBanner({ error }: ErrorBannerProps) {
  const isRateLimit = error.code === 'RATE_LIMITED';
  const resetTimeFormatted = error.rateLimit?.resetAt
    ? new Date(error.rateLimit.resetAt).toLocaleString()
    : null;

  return (
    <section
      role="alert"
      className={`rounded-lg border p-4 ${
        isRateLimit
          ? 'border-amber-300 bg-amber-50/70 dark:border-amber-900/70 dark:bg-amber-950/30'
          : 'border-red-300 bg-red-50/70 dark:border-red-900/70 dark:bg-red-950/30'
      }`}
    >
      <div className="flex items-start gap-3">
        <ErrorIcon code={error.code} />
        <div className="min-w-0 flex-1 space-y-1">
          <h3
            className={`text-sm font-semibold ${
              isRateLimit
                ? 'text-amber-900 dark:text-amber-200'
                : 'text-red-900 dark:text-red-200'
            }`}
          >
            {getErrorHeading(error.code)}
          </h3>
          <p
            className={`text-sm ${
              isRateLimit
                ? 'text-amber-800 dark:text-amber-300/90'
                : 'text-red-800 dark:text-red-300/90'
            }`}
          >
            {error.message}
          </p>
          {resetTimeFormatted && (
            <p className="font-mono text-xs text-amber-800 dark:text-amber-300">
              Quota resets: {resetTimeFormatted}
            </p>
          )}
          {error.code === 'NOT_FOUND_OR_PRIVATE' && (
            <p className="text-xs text-red-700 dark:text-red-300/80">
              GitHub returns HTTP 404 for both private and nonexistent repositories when queried
              without authentication. CloneCheck does not store or transmit access tokens.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
