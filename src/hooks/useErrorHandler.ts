import { useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';
import { createAppError, parseSupabaseError, NetworkError, APIError, ValidationError, AuthError } from '../lib/errors';
import { logError } from '../lib/errorLogger';

export interface ErrorHandlerOptions {
  showToast?: boolean;
  logError?: boolean;
  onError?: (error: unknown) => void;
  customMessage?: string;
}

export function useErrorHandler() {
  const toast = useToast();

  const handleError = useCallback((
    error: unknown,
    options: ErrorHandlerOptions = {}
  ) => {
    const {
      showToast: shouldShowToast = true,
      logError: shouldLogError = true,
      onError,
      customMessage,
    } = options;

    let appError;

    try {
      if (error && typeof error === 'object' && 'code' in error) {
        appError = parseSupabaseError(error);
      } else {
        appError = createAppError(error);
      }
    } catch (parseError) {
      appError = createAppError(parseError);
    }

    if (shouldLogError) {
      logError(appError);
    }

    if (shouldShowToast) {
      const message = customMessage || appError.userMessage;

      if (appError.type === 'VALIDATION') {
        toast.warning('Validation Error', message);
      } else if (appError.severity === 'CRITICAL' || appError.severity === 'HIGH') {
        toast.error('Error', message, 10000);
      } else {
        toast.error('Error', message);
      }
    }

    onError?.(error);

    return appError;
  }, [toast]);

  const handleNetworkError = useCallback((error: unknown, options: ErrorHandlerOptions = {}) => {
    const networkError = new NetworkError(
      error instanceof Error ? error.message : 'Network error occurred'
    );
    return handleError(networkError, {
      ...options,
      customMessage: options.customMessage || 'Unable to connect. Please check your internet connection.',
    });
  }, [handleError]);

  const handleAPIError = useCallback((
    error: unknown,
    statusCode?: number,
    options: ErrorHandlerOptions = {}
  ) => {
    const apiError = new APIError(
      error instanceof Error ? error.message : 'API error occurred',
      undefined,
      statusCode
    );
    return handleError(apiError, options);
  }, [handleError]);

  const handleValidationError = useCallback((
    message: string,
    fields?: Record<string, string>,
    options: ErrorHandlerOptions = {}
  ) => {
    const validationError = new ValidationError(message, fields);
    return handleError(validationError, options);
  }, [handleError]);

  const handleAuthError = useCallback((error: unknown, options: ErrorHandlerOptions = {}) => {
    const authError = new AuthError(
      error instanceof Error ? error.message : 'Authentication error occurred'
    );
    return handleError(authError, {
      ...options,
      customMessage: options.customMessage || 'Authentication failed. Please sign in again.',
    });
  }, [handleError]);

  return {
    handleError,
    handleNetworkError,
    handleAPIError,
    handleValidationError,
    handleAuthError,
  };
}
