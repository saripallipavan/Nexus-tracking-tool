import { supabase } from './supabase';
import { AppError, ErrorSeverity } from './errors';

export interface ErrorLog {
  id?: string;
  error_type: string;
  severity: string;
  message: string;
  user_message: string;
  code?: string;
  context?: Record<string, unknown>;
  user_id?: string;
  user_agent?: string;
  url?: string;
  timestamp: string;
}

const ERROR_QUEUE: AppError[] = [];
const MAX_QUEUE_SIZE = 50;
const BATCH_INTERVAL = 5000;
let batchTimeout: NodeJS.Timeout | null = null;

export async function logError(error: AppError): Promise<void> {
  console.error('[Error Logger]', {
    type: error.type,
    severity: error.severity,
    message: error.message,
    userMessage: error.userMessage,
    context: error.context,
  });

  if (error.severity === ErrorSeverity.CRITICAL || error.severity === ErrorSeverity.HIGH) {
    await persistErrorImmediately(error);
  } else {
    queueError(error);
  }
}

function queueError(error: AppError): void {
  ERROR_QUEUE.push(error);

  if (ERROR_QUEUE.length >= MAX_QUEUE_SIZE) {
    flushErrorQueue();
  } else if (!batchTimeout) {
    batchTimeout = setTimeout(() => {
      flushErrorQueue();
    }, BATCH_INTERVAL);
  }
}

async function flushErrorQueue(): Promise<void> {
  if (batchTimeout) {
    clearTimeout(batchTimeout);
    batchTimeout = null;
  }

  if (ERROR_QUEUE.length === 0) return;

  const errors = ERROR_QUEUE.splice(0, ERROR_QUEUE.length);

  try {
    await persistErrors(errors);
  } catch (err) {
    console.error('[Error Logger] Failed to persist errors:', err);
  }
}

async function persistErrorImmediately(error: AppError): Promise<void> {
  try {
    await persistErrors([error]);
  } catch (err) {
    console.error('[Error Logger] Failed to persist critical error:', err);
  }
}

async function persistErrors(errors: AppError[]): Promise<void> {
  if (!navigator.onLine) {
    console.warn('[Error Logger] Offline - errors will be logged when connection is restored');
    return;
  }

  // Check if any error is an AuthError or 401 APIError to avoid infinite loops
  const hasAuthError = errors.some(
    (e) =>
      e.type === 'AUTH' ||
      (e.type === 'API' && (e.originalError as any)?.statusCode === 401) ||
      e.message.includes('401') ||
      e.message.includes('JWT') ||
      e.message.includes('Invalid API key') ||
      e.message.includes('Unauthorized')
  );

  if (hasAuthError) {
    console.warn('[Error Logger] Skipping database persistence for auth errors to prevent loops');
    return;
  }

  const errorLogs: Omit<ErrorLog, 'id'>[] = errors.map((error) => ({
    error_type: error.type,
    severity: error.severity,
    message: error.message,
    user_message: error.userMessage,
    code: error.code,
    context: error.context,
    user_id: undefined,
    user_agent: navigator.userAgent,
    url: window.location.href,
    timestamp: error.timestamp.toISOString(),
  }));

  const { error: dbError } = await supabase
    .from('error_logs')
    .insert(errorLogs);

  if (dbError) {
    console.error('[Error Logger] Database error:', dbError);
  }
}

export async function getErrorLogs(filters?: {
  severity?: ErrorSeverity;
  type?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
}): Promise<ErrorLog[]> {
  let query = supabase
    .from('error_logs')
    .select('*')
    .order('timestamp', { ascending: false });

  if (filters?.severity) {
    query = query.eq('severity', filters.severity);
  }

  if (filters?.type) {
    query = query.eq('error_type', filters.type);
  }

  if (filters?.startDate) {
    query = query.gte('timestamp', filters.startDate.toISOString());
  }

  if (filters?.endDate) {
    query = query.lte('timestamp', filters.endDate.toISOString());
  }

  if (filters?.limit) {
    query = query.limit(filters.limit);
  } else {
    query = query.limit(100);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[Error Logger] Failed to fetch error logs:', error);
    return [];
  }

  return data || [];
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    flushErrorQueue();
  });

  window.addEventListener('online', () => {
    console.log('[Error Logger] Connection restored - flushing error queue');
    flushErrorQueue();
  });
}
