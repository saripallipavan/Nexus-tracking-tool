// src/App.tsx
import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineBanner } from './components/OfflineBanner';
import { AuthForm } from './components/AuthForm';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { AttendanceManagement } from './components/AttendanceManagement';
import { TaskManagement } from './components/TaskManagement';
import { PaperManagement } from './components/PaperManagement';
import { AuthorManagement } from './components/AuthorManagement';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { KanbanBoard } from './components/KanbanBoard';
import { EmployeeManagement } from './components/EmployeeManagement';
import { Settings } from './components/Settings';
import { ClientManagement } from './components/ClientManagement';
import { HROnboarding } from './components/HROnboarding';
import { CalendarView } from './components/CalendarView';
import { AuditLogViewer } from './components/AuditLogViewer';
import { PerformanceReviews } from './components/PerformanceReviews';
import { LeaveManagement } from './components/LeaveManagement';
import { DailyWorkLog } from './components/DailyWorkLog';
import { PaymentDetails } from './components/PaymentDetails';
import { ProfileError } from './components/ProfileError';

function AppContent() {
  const { user, employee, loading, profileError, signOut, refreshProfile } = useAuth();
  const [activeView, setActiveView] = useState<string>('dashboard');
  const [selectedId, setSelectedId] = useState<string | undefined>();

  console.log('Auth state -> user:', user, 'loading:', loading);

  // Reset view to dashboard when user logs out
  useEffect(() => {
    if (!user) {
      setActiveView('dashboard');
      setSelectedId(undefined);
    }
  }, [user]);

  // Check for logout param
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('logout') === 'true') {
      signOut();
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [signOut]);

  // 🔹 Only show spinner when we are loading AND no user yet
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-white mx-auto mb-4"></div>
          <p className="text-white text-lg mb-4">Loading...</p>
        </div>
      </div>
    );
  }

  // 🔹 When not loading and still no user -> show login / signup
  if (!user) {
    return <AuthForm />;
  }

  // 🔹 If user exists but profile failed to load
  if (profileError || !employee) {
    return (
      <ProfileError
        error={profileError || new Error('Profile not found')}
        onRetry={refreshProfile}
        onSignOut={signOut}
      />
    );
  }



  // 🔹 If we have a user, always show app (even if loading flag glitches)
  const handleNavigate = (view: string, id?: string) => {
    setActiveView(view);
    setSelectedId(id);
  };

  const renderView = () => {
    switch (activeView) {
      case 'myattendance':
      case 'attendance':
        return <AttendanceManagement />;
      case 'dailyworklog':
      case 'myworklog':
        return <DailyWorkLog viewMode="personal" />;
      case 'employeeworklog':
        return <DailyWorkLog viewMode="team" />;
      case 'tasks':
        return (
          <TaskManagement
            initialTaskId={selectedId}
            onNavigate={handleNavigate}
          />
        );
      case 'papers':
        return (
          <PaperManagement
            initialPaperId={selectedId}
            onNavigate={handleNavigate}
          />
        );
      case 'authors':
        return <AuthorManagement />;
      case 'clients':
        return <ClientManagement />;
      case 'employees':
        return <EmployeeManagement />;
      case 'reports':
        return <AnalyticsDashboard />;
      case 'kanban':
        return <KanbanBoard />;
      case 'calendarview':
        return <CalendarView />;
      case 'auditlog':
        return <AuditLogViewer />;
      case 'teamreviews':
      case 'myreviews':
      case 'performancereviews':
        return <PerformanceReviews />;
      case 'myleave':
        return <LeaveManagement viewMode="personal" />;
      case 'leaveapprovals':
      case 'leavemanagement':
        return <LeaveManagement viewMode="management" />;
      case 'attendancereports':
        return <AttendanceManagement />;
      case 'onboarding':
        return <HROnboarding />;
      case 'paymentdetails':
        return <PaymentDetails />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard onNavigate={handleNavigate} />;
    }
  };

  return (
    <>
      <OfflineBanner />
      <Layout activeView={activeView} onNavigate={handleNavigate}>
        {renderView()}
      </Layout>
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
