
import { AlertCircle, RefreshCw, LogOut } from 'lucide-react';

interface ProfileErrorProps {
    error: Error | null;
    onRetry: () => void;
    onSignOut: () => void;
}

export function ProfileError({ error, onRetry, onSignOut }: ProfileErrorProps) {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-800 p-8 rounded-lg shadow-xl max-w-md w-full text-center border border-slate-200 dark:border-slate-700">
                <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                    <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
                </div>

                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                    Profile Load Error
                </h2>

                <p className="text-slate-600 dark:text-slate-300 mb-6">
                    {error?.message || "We couldn't load your user profile. This might be due to a connection issue or a missing account record."}
                </p>

                <div className="space-y-3">
                    <button
                        onClick={onRetry}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
                    >
                        <RefreshCw className="w-4 h-4" />
                        Retry Connection
                    </button>

                    <button
                        onClick={onSignOut}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg transition-colors font-medium"
                    >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                    </button>
                </div>
            </div>
        </div>
    );
}
