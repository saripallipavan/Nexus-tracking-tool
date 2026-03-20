export enum ErrorType {
  NETWORK = 'NETWORK',
  API = 'API',
  VALIDATION = 'VALIDATION',
  AUTH = 'AUTH',
  DATABASE = 'DATABASE',
  UNKNOWN = 'UNKNOWN',
}

export enum ErrorSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export interface AppError {
  type: ErrorType;
  severity: ErrorSeverity;
  message: string;
  userMessage: string;
  code?: string;
  originalError?: unknown;
  context?: Record<string, unknown>;
  timestamp: Date;
  retryable: boolean;
}

export class NetworkError extends Error {
  public readonly type = ErrorType.NETWORK;
  public readonly severity = ErrorSeverity.MEDIUM;
  public readonly retryable = true;

  constructor(message: string, public code?: string) {
    super(message);
    this.name = 'NetworkError';
  }
}

export class APIError extends Error {
  public readonly type = ErrorType.API;
  public readonly retryable: boolean;

  constructor(
    message: string,
    public code?: string,
    public statusCode?: number,
    public severity: ErrorSeverity = ErrorSeverity.MEDIUM
  ) {
    super(message);
    this.name = 'APIError';
    this.retryable = statusCode ? statusCode >= 500 : false;
  }
}

export class ValidationError extends Error {
  public readonly type = ErrorType.VALIDATION;
  public readonly severity = ErrorSeverity.LOW;
  public readonly retryable = false;

  constructor(message: string, public fields?: Record<string, string>) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class AuthError extends Error {
  public readonly type = ErrorType.AUTH;
  public readonly severity = ErrorSeverity.HIGH;
  public readonly retryable = false;

  constructor(message: string, public code?: string) {
    super(message);
    this.name = 'AuthError';
  }
}

export class DatabaseError extends Error {
  public readonly type = ErrorType.DATABASE;
  public readonly severity = ErrorSeverity.HIGH;
  public readonly retryable = true;

  constructor(message: string, public code?: string) {
    super(message);
    this.name = 'DatabaseError';
  }
}

export function createAppError(error: unknown, context?: Record<string, unknown>): AppError {
  const timestamp = new Date();

  if (error instanceof NetworkError) {
    return {
      type: error.type,
      severity: error.severity,
      message: error.message,
      userMessage: 'Unable to connect to the server. Please check your internet connection.',
      code: error.code,
      originalError: error,
      context,
      timestamp,
      retryable: error.retryable,
    };
  }

  if (error instanceof APIError) {
    return {
      type: error.type,
      severity: error.severity,
      message: error.message,
      userMessage: error.statusCode === 404
        ? 'The requested resource was not found.'
        : error.statusCode && error.statusCode >= 500
        ? 'Server error. Please try again later.'
        : 'An error occurred while processing your request.',
      code: error.code,
      originalError: error,
      context,
      timestamp,
      retryable: error.retryable,
    };
  }

  if (error instanceof ValidationError) {
    return {
      type: error.type,
      severity: error.severity,
      message: error.message,
      userMessage: error.message,
      originalError: error,
      context: { ...context, fields: error.fields },
      timestamp,
      retryable: error.retryable,
    };
  }

  if (error instanceof AuthError) {
    return {
      type: error.type,
      severity: error.severity,
      message: error.message,
      userMessage: 'Authentication failed. Please sign in again.',
      code: error.code,
      originalError: error,
      context,
      timestamp,
      retryable: error.retryable,
    };
  }

  if (error instanceof DatabaseError) {
    return {
      type: error.type,
      severity: error.severity,
      message: error.message,
      userMessage: 'Database error. Please try again.',
      code: error.code,
      originalError: error,
      context,
      timestamp,
      retryable: error.retryable,
    };
  }

  if (error instanceof Error) {
    return {
      type: ErrorType.UNKNOWN,
      severity: ErrorSeverity.MEDIUM,
      message: error.message,
      userMessage: 'An unexpected error occurred. Please try again.',
      originalError: error,
      context,
      timestamp,
      retryable: false,
    };
  }

  return {
    type: ErrorType.UNKNOWN,
    severity: ErrorSeverity.MEDIUM,
    message: String(error),
    userMessage: 'An unexpected error occurred. Please try again.',
    originalError: error,
    context,
    timestamp,
    retryable: false,
  };
}

export function parseSupabaseError(error: unknown): AppError {
  const supabaseError = error as any;

  if (supabaseError?.message?.includes('network') || supabaseError?.message?.includes('fetch')) {
    throw new NetworkError(supabaseError.message, supabaseError.code);
  }

  if (supabaseError?.code === 'PGRST116') {
    throw new APIError('Resource not found', supabaseError.code, 404, ErrorSeverity.LOW);
  }

  if (supabaseError?.code?.startsWith('PGRST') || supabaseError?.code?.startsWith('23')) {
    throw new DatabaseError(supabaseError.message || 'Database error', supabaseError.code);
  }

  if (supabaseError?.message?.includes('JWT') || supabaseError?.message?.includes('auth')) {
    throw new AuthError(supabaseError.message || 'Authentication error', supabaseError.code);
  }

  return createAppError(error);
}
