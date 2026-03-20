import { useState, useCallback } from 'react';

interface RetryOptions {
  maxRetries?: number;
  retryDelay?: number;
  exponentialBackoff?: boolean;
  onRetry?: (attemptNumber: number, error: Error) => void;
}

interface RetryState {
  isRetrying: boolean;
  attemptNumber: number;
  lastError: Error | null;
}

export function useRetry<T>(
  asyncFunction: () => Promise<T>,
  options: RetryOptions = {}
) {
  const {
    maxRetries = 3,
    retryDelay = 1000,
    exponentialBackoff = true,
    onRetry,
  } = options;

  const [retryState, setRetryState] = useState<RetryState>({
    isRetrying: false,
    attemptNumber: 0,
    lastError: null,
  });

  const execute = useCallback(
    async (): Promise<T> => {
      let attemptNumber = 0;

      while (attemptNumber <= maxRetries) {
        try {
          const result = await asyncFunction();

          setRetryState({
            isRetrying: false,
            attemptNumber: 0,
            lastError: null,
          });

          return result;
        } catch (error) {
          attemptNumber++;

          const typedError = error instanceof Error ? error : new Error(String(error));

          setRetryState({
            isRetrying: attemptNumber <= maxRetries,
            attemptNumber,
            lastError: typedError,
          });

          if (attemptNumber > maxRetries) {
            throw typedError;
          }

          if (onRetry) {
            onRetry(attemptNumber, typedError);
          }

          const delay = exponentialBackoff
            ? retryDelay * Math.pow(2, attemptNumber - 1)
            : retryDelay;

          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }

      throw retryState.lastError || new Error('Max retries exceeded');
    },
    [asyncFunction, maxRetries, retryDelay, exponentialBackoff, onRetry]
  );

  return {
    execute,
    ...retryState,
  };
}

export function withRetry<T>(
  asyncFunction: () => Promise<T>,
  options?: RetryOptions
): Promise<T> {
  const {
    maxRetries = 3,
    retryDelay = 1000,
    exponentialBackoff = true,
    onRetry,
  } = options || {};

  return new Promise(async (resolve, reject) => {
    let attemptNumber = 0;

    while (attemptNumber <= maxRetries) {
      try {
        const result = await asyncFunction();
        resolve(result);
        return;
      } catch (error) {
        attemptNumber++;

        const typedError = error instanceof Error ? error : new Error(String(error));

        if (attemptNumber > maxRetries) {
          reject(typedError);
          return;
        }

        if (onRetry) {
          onRetry(attemptNumber, typedError);
        }

        const delay = exponentialBackoff
          ? retryDelay * Math.pow(2, attemptNumber - 1)
          : retryDelay;

        await new Promise((res) => setTimeout(res, delay));
      }
    }
  });
}
