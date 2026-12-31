import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CompatibilityReport,
  RateLimitInfo,
  ScanError,
  ScanStage,
  scanGitHubRepository,
} from '../engine';

export interface ScannerState {
  readonly stage: ScanStage;
  readonly progressMessage: string;
  readonly urlNote: string | null;
  readonly report: CompatibilityReport | null;
  readonly error: ScanError | null;
  readonly rateLimit: RateLimitInfo | null;
  readonly cancelledNotice: string | null;
}

const INITIAL_STATE: ScannerState = {
  stage: 'idle',
  progressMessage: '',
  urlNote: null,
  report: null,
  error: null,
  rateLimit: null,
  cancelledNotice: null,
};

export function useScanner() {
  const [state, setState] = useState<ScannerState>(INITIAL_STATE);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const scan = useCallback(async (repoUrl: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState((prev) => ({
      ...prev,
      stage: 'validating',
      progressMessage: 'Validating GitHub repository URL…',
      urlNote: null,
      report: null,
      error: null,
      cancelledNotice: null,
    }));

    try {
      const report = await scanGitHubRepository(repoUrl, {
        signal: controller.signal,
        onProgress: (event) => {
          if (abortRef.current !== controller || controller.signal.aborted) {
            return;
          }
          setState((prev) => ({
            ...prev,
            stage: event.stage,
            progressMessage: event.message,
            urlNote: event.note ?? prev.urlNote,
          }));
        },
      });

      if (abortRef.current !== controller || controller.signal.aborted) {
        return;
      }

      abortRef.current = null;
      setState({
        stage: 'complete',
        progressMessage: '',
        urlNote: null,
        report,
        error: null,
        rateLimit: report.rateLimit,
        cancelledNotice: null,
      });
    } catch (err) {
      if (abortRef.current !== controller) {
        return;
      }
      abortRef.current = null;

      if (err instanceof ScanError && err.code === 'ABORTED') {
        setState((prev) => ({
          ...prev,
          stage: 'idle',
          progressMessage: '',
          error: null,
          cancelledNotice: 'Scan cancelled before completion.',
        }));
        return;
      }

      const scanError =
        err instanceof ScanError
          ? err
          : new ScanError(
              'API_ERROR',
              err instanceof Error ? err.message : 'An unexpected error occurred during scanning.'
            );

      setState((prev) => ({
        ...prev,
        stage: 'error',
        progressMessage: '',
        report: null,
        error: scanError,
        rateLimit: scanError.rateLimit ?? prev.rateLimit,
        cancelledNotice: null,
      }));
    }
  }, []);

  const isScanning =
    state.stage === 'validating' ||
    state.stage === 'fetching-metadata' ||
    state.stage === 'fetching-tree' ||
    state.stage === 'analyzing';

  return {
    ...state,
    isScanning,
    scan,
    cancel,
  };
}
