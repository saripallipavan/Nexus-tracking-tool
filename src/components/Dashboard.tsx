import { useAuth } from '../contexts/AuthContext';
import { AdminDashboard } from './dashboards/AdminDashboard';
import { HRDashboard } from './dashboards/HRDashboard';
import { ManagerDashboard } from './dashboards/ManagerDashboard';
import { TeamLeadDashboard } from './dashboards/TeamLeadDashboard';
import { EmployeeDashboard } from './dashboards/EmployeeDashboard';
import { InternDashboard } from './dashboards/InternDashboard';
import { AlertCircle } from 'lucide-react';

interface DashboardProps {
  onNavigate?: (view: string) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { employee, signOut, refreshProfile, profileError } = useAuth();

  if (!employee) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-6">
        <AlertCircle className="w-16 h-16 text-yellow-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Profile Not Found</h2>
        <p className="text-slate-600 dark:text-slate-400 max-w-md mb-6">
          We couldn't find your employee profile. Please contact your administrator or HR to ensure your account is properly set up.
        </p>

        {/* Diagnostic Error Message */}
        {/* Diagnostic Error Message */}
        {profileError && (
          <div className="mb-6 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400 max-w-md break-all text-left">
            <strong>Diagnostic Error:</strong> {profileError.message}
            {profileError.stack && <div className="mt-2 text-xs opacity-75 whitespace-pre-wrap">{profileError.stack}</div>}
          </div>
        )}

        <details className="mb-6 text-left w-full max-w-md text-xs text-slate-500">
          <summary className="cursor-pointer hover:text-slate-700 dark:hover:text-slate-300">Technical Details</summary>
          <div className="mt-2 p-2 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 font-mono">
            <p>User ID: {useAuth().user?.id || 'null'}</p>
            <p>Session: {useAuth().session ? 'Valid' : 'Invalid'}</p>
            <p>Loading: {String(useAuth().loading)}</p>
          </div>
        </details>

        <div className="flex gap-4">
          <button
            onClick={() => refreshProfile().then(() => window.location.reload())}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retry Connection
          </button>
          <button
            onClick={() => signOut()}
            className="px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <DashboardContent employee={employee} onNavigate={onNavigate} />
  );
}

function DashboardContent({ employee, onNavigate }: { employee: any, onNavigate?: (view: string) => void }) {
  // Role-Based Routing
  switch (employee.role) {
    case 'Admin':
      return <AdminDashboard onNavigate={onNavigate} />;
    case 'HR':
      return <HRDashboard onNavigate={onNavigate} />;
    case 'Manager':
      return <ManagerDashboard onNavigate={onNavigate} />;
    case 'Team Lead':
      return <TeamLeadDashboard onNavigate={onNavigate} />;
    case 'Employee':
      return <EmployeeDashboard onNavigate={onNavigate} />;
    case 'Intern':
      return <InternDashboard onNavigate={onNavigate} />;
    default:
      console.warn('Unknown role:', employee.role);
      return <EmployeeDashboard onNavigate={onNavigate} />;
  }
}


