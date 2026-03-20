import { ReactNode, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import {
  LayoutDashboard,

  FileText,
  ClipboardList,
  UserCheck,
  LogOut,
  Menu,
  X,
  Calendar,
  BarChart3,
  Settings,
  Columns,
  Briefcase,
  UserPlus,
  Shield,
  Award,
  Umbrella,
  CheckSquare,
  BookOpen,
  Wallet,
  Sun,
  Moon,
} from 'lucide-react';
import { NotificationBell } from './NotificationBell';
import { GlobalSearchBar } from './GlobalSearchBar';


interface LayoutProps {
  children: ReactNode;
  activeView?: string;
  onNavigate?: (view: string) => void;
}

interface NavItem {
  icon: any;
  label: string;
  roles: string[];
  onClick?: () => void;
}

export function Layout({ children, activeView = 'dashboard', onNavigate }: LayoutProps) {
  const { employee, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  // Determine if mobile (simplistic check, but works for client-side init)
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };
  const getNavigationForRole = (): NavItem[] => {
    // 1. Employee / Intern Custom Order
    if (employee?.role === 'Employee' || employee?.role === 'Intern') {
      return [
        { icon: LayoutDashboard, label: 'Dashboard', roles: ['Employee', 'Intern'] },
        { icon: Calendar, label: 'My Attendance', roles: ['Employee', 'Intern'] },
        { icon: BookOpen, label: 'Daily Work Log', roles: ['Employee', 'Intern'] },
        { icon: Wallet, label: 'Payment Details', roles: ['Employee', 'Intern'] },
        { icon: Calendar, label: 'Calendar View', roles: ['Employee', 'Intern'] },
        { icon: Columns, label: 'Kanban', roles: ['Employee'] }, // Interns might not need Kanban if restricted, but kept consistent with previous logic
        { icon: Briefcase, label: 'Clients', roles: ['Employee'] },
        { icon: FileText, label: 'Papers', roles: ['Employee', 'Intern'] },
        { icon: ClipboardList, label: 'Tasks', roles: ['Employee', 'Intern'] },
        { icon: Award, label: 'My Reviews', roles: ['Employee', 'Intern'] },
        { icon: Umbrella, label: 'My Leave', roles: ['Employee', 'Intern'] },
        { icon: Settings, label: 'Settings', roles: ['Employee', 'Intern'] },
      ];
    }

    // 2. HR Custom Order
    if (employee?.role === 'HR') {
      return [
        { icon: LayoutDashboard, label: 'Dashboard', roles: ['HR'] },
        { icon: Calendar, label: 'My Attendance', roles: ['HR'] },
        { icon: CheckSquare, label: 'Attendance Reports', roles: ['HR'] },
        { icon: BookOpen, label: 'My Work Log', roles: ['HR'], onClick: () => { if (onNavigate) onNavigate('dailyworklog'); } },
        // Note: 'Daily Work Log' view usually maps to 'dailyworklog'. 
        // We Use 'My Work Log' label, but mapped view key might be 'myworklog' if we change App.tsx, 
        // or we rely on standard lowercasing 'myworklog'. 
        // Actually, to keep it simple, I will use the standard label 'Daily Work Log' for the personal one if preferred,
        // BUT user asked for "My Work Log". I will ensure App.tsx handles 'myworklog' or I use the existing 'dailyworklog' key via onClick or just label.
        // Let's use specific labels and rely on App.tsx mapping or onClick overrides.
        // To be safe, I'll use standard label 'Daily Work Log' for personal to match existing "Employee" view, 
        // and 'Employee Work Log' for team. 
        // User said: "my work log shows only her worklog". 
        // I will use label 'My Work Log' and map it to 'dailyworklog' (personal view).

        { icon: BookOpen, label: 'Employee Work Log', roles: ['HR'] },

        { icon: UserCheck, label: 'Employees', roles: ['HR'] },
        { icon: UserPlus, label: 'Onboarding', roles: ['HR'] },
        // Payment Details moved to Settings
        { icon: Umbrella, label: 'Leave Approvals', roles: ['HR'] },
        { icon: Award, label: 'Team Reviews', roles: ['HR'] },
        { icon: BarChart3, label: 'Reports', roles: ['HR'] },

        { icon: Shield, label: 'Audit Log', roles: ['HR'] },
        { icon: Settings, label: 'Settings', roles: ['HR'] },
      ];
    }

    // 3. Admin / Manager / Team Lead (Management) Order
    return [
      { icon: LayoutDashboard, label: 'Dashboard', roles: ['Admin', 'Manager', 'Team Lead'] },
      
      // Moved to top as requested
      { icon: Calendar, label: 'My Attendance', roles: ['Team Lead'] },
      { icon: BookOpen, label: 'Daily Work Log', roles: ['Team Lead'] },

      { icon: UserCheck, label: 'Employees', roles: ['Admin', 'Manager', 'Team Lead'] },
      { icon: CheckSquare, label: 'Attendance Reports', roles: ['Admin', 'Manager'] },
      { icon: UserPlus, label: 'Onboarding', roles: ['Admin', 'Manager'] },
      { icon: Wallet, label: 'Payment Details', roles: ['Admin', 'Manager', 'Team Lead'] },
      { icon: Columns, label: 'Kanban', roles: ['Admin', 'Manager', 'Team Lead'] },
      { icon: ClipboardList, label: 'Tasks', roles: ['Admin', 'Manager', 'Team Lead'] },
      { icon: FileText, label: 'Papers', roles: ['Admin', 'Manager', 'Team Lead'] },
      { icon: Briefcase, label: 'Clients', roles: ['Admin', 'Manager', 'Team Lead'] },
      { icon: Umbrella, label: 'Leave Approvals', roles: ['Admin', 'Manager', 'Team Lead'] },
      { icon: Award, label: 'Team Reviews', roles: ['Admin', 'Manager', 'Team Lead'] },
      { icon: BarChart3, label: 'Reports', roles: ['Admin', 'Manager', 'Team Lead'] },
      { icon: Calendar, label: 'Calendar View', roles: ['Admin', 'Manager', 'Team Lead'] },

      { icon: Umbrella, label: 'My Leave', roles: ['Team Lead'] },
      { icon: Award, label: 'My Reviews', roles: ['Team Lead'] },

      { icon: Shield, label: 'Audit Log', roles: ['Admin', 'Manager'] },
      { icon: Settings, label: 'Settings', roles: ['Admin', 'Manager', 'Team Lead'] },
    ];
  };

  const navigation = getNavigationForRole();

  const filteredNavigation = navigation.filter(item =>
    employee?.role && item.roles.includes(employee.role)
  );

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 transform transition-transform duration-200 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Nexus</h1>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-600 dark:text-slate-400" />
              </button>
            </div>
            {employee && (
              <div className="mt-4 p-3 bg-blue-50 dark:bg-slate-700 rounded-lg">
                <p className="text-sm font-medium text-slate-900 dark:text-white">{employee.name}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{employee.role}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{employee.department || 'No Department'}</p>
              </div>
            )}
          </div>

          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {filteredNavigation.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={() => {
                    const view = item.label.toLowerCase().replace(/\s+/g, '');
                    console.log('Navigation clicked:', item.label, '-> view:', view);
                    if (onNavigate) onNavigate(view);
                    if ((item as any).onClick) (item as any).onClick();
                    // Close sidebar on mobile when navigating
                    if (window.innerWidth < 1024) setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeView === item.label.toLowerCase().replace(/\s+/g, '')
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 dark:border-slate-700">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-4 py-3 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      <div className={`transition-all duration-200 ${sidebarOpen ? 'lg:pl-64' : ''}`}>
        <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-40 transition-colors duration-200">
          <div className="flex items-center justify-between px-6 py-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              <Menu className="w-6 h-6 text-slate-600 dark:text-slate-300" />
            </button>

            <div className="flex items-center gap-4">
              <GlobalSearchBar onNavigate={onNavigate} />
              <button
                onClick={toggleTheme}
                className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <NotificationBell />
            </div>
          </div>
        </header>

        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
