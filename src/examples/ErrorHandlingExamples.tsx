import { useErrorHandler } from '../hooks/useErrorHandler';
import { useAsyncOperation } from '../hooks/useAsyncOperation';
import { useToast } from '../contexts/ToastContext';
import { supabase } from '../lib/supabase';
import { NetworkError } from '../lib/errors';

export function ErrorHandlingExamples() {
  const { handleError, handleValidationError } = useErrorHandler();
  const { execute, loading } = useAsyncOperation();
  const toast = useToast();

  const exampleNetworkError = async () => {
    try {
      const response = await fetch('https://api.example.com/data');
      if (!response.ok) {
        throw new NetworkError('Failed to fetch data');
      }
    } catch (error) {
      handleError(error, {
        customMessage: 'Unable to load data. Please check your connection.',
      });
    }
  };

  const exampleAPIError = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('id', 'non-existent-id')
        .maybeSingle();

      if (error) throw error;
      return data;
    } catch (error) {
      handleError(error);
    }
  };

  const exampleValidationError = () => {
    const email = 'invalid-email';
    const password = '123';

    if (!email.includes('@')) {
      handleValidationError('Please enter a valid email address', {
        email: 'Invalid email format',
      });
      return;
    }

    if (password.length < 6) {
      handleValidationError('Password must be at least 6 characters', {
        password: 'Too short',
      });
      return;
    }
  };

  const exampleAsyncOperation = async () => {
    await execute(
      async () => {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const random = Math.random();
        if (random < 0.5) {
          throw new Error('Random failure');
        }
        return { success: true };
      },
      {
        successMessage: 'Operation completed successfully',
        errorMessage: 'Operation failed',
        retryCount: 2,
        retryDelay: 1000,
      }
    );
  };

  const exampleManualToast = () => {
    toast.success('Success', 'This is a success message');
    setTimeout(() => {
      toast.error('Error', 'This is an error message');
    }, 1000);
    setTimeout(() => {
      toast.warning('Warning', 'This is a warning message');
    }, 2000);
    setTimeout(() => {
      toast.info('Info', 'This is an info message');
    }, 3000);
  };

  return (
    <div className="p-8 space-y-4">
      <h2 className="text-2xl font-bold text-white mb-4">Error Handling Examples</h2>

      <div className="space-y-2">
        <button
          onClick={exampleNetworkError}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
        >
          Trigger Network Error
        </button>

        <button
          onClick={exampleAPIError}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
        >
          Trigger API Error
        </button>

        <button
          onClick={exampleValidationError}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
        >
          Trigger Validation Error
        </button>

        <button
          onClick={exampleAsyncOperation}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {loading ? 'Processing...' : 'Async Operation (50% fail chance)'}
        </button>

        <button
          onClick={exampleManualToast}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
        >
          Show All Toast Types
        </button>

        <button
          onClick={() => {
            throw new Error('Unhandled error - will be caught by ErrorBoundary');
          }}
          className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded"
        >
          Trigger Error Boundary
        </button>
      </div>

      <div className="mt-8 p-4 bg-slate-800 rounded text-white text-sm">
        <h3 className="font-bold mb-2">Features Demonstrated:</h3>
        <ul className="list-disc list-inside space-y-1">
          <li>Network error handling with custom messages</li>
          <li>API error parsing from Supabase</li>
          <li>Form validation errors</li>
          <li>Async operations with retry logic</li>
          <li>Toast notifications for all types</li>
          <li>Error boundary for unhandled errors</li>
          <li>Error logging to database</li>
          <li>Offline detection and banner</li>
        </ul>
      </div>
    </div>
  );
}
