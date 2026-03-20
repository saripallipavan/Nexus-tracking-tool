import { useState, useCallback } from 'react';
import { useErrorHandler } from './useErrorHandler';
import { useToast } from '../contexts/ToastContext';

export interface AsyncOperationOptions {
  onSuccess?: (data: any) => void;
  onError?: (error: unknown) => void;
  successMessage?: string;
  errorMessage?: string;
  retryCount?: number;
  retryDelay?: number;
}

export function useAsyncOperation<T = any>() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [data, setData] = useState<T | null>(null);
  const { handleError } = useErrorHandler();
  const toast = useToast();

  const execute = useCallback(async (
    operation: () => Promise<T>,
    options: AsyncOperationOptions = {}
  ): Promise<T | null> => {
    const {
      onSuccess,
      onError,
      successMessage,
      errorMessage,
      retryCount = 0,
      retryDelay = 1000,
    } = options;

    setLoading(true);
    setError(null);

    let lastError: unknown;
    let attempts = 0;

    while (attempts <= retryCount) {
      try {
        const result = await operation();
        setData(result);
        setLoading(false);

        if (successMessage) {
          toast.success('Success', successMessage);
        }

        onSuccess?.(result);
        return result;
      } catch (err) {
        lastError = err;
        attempts++;

        if (attempts <= retryCount) {
          console.log(`[useAsyncOperation] Retry attempt ${attempts}/${retryCount}`);
          await new Promise(resolve => setTimeout(resolve, retryDelay * attempts));
        }
      }
    }

    setError(lastError);
    setLoading(false);

    handleError(lastError, {
      customMessage: errorMessage,
    });

    onError?.(lastError);
    return null;
  }, [handleError, toast]);

  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setData(null);
  }, []);

  return {
    execute,
    loading,
    error,
    data,
    reset,
  };
}
