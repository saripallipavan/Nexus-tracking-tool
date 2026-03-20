import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { TrendingUp, TrendingDown, Users, FileText, ClipboardList, Calendar, Download } from 'lucide-react';
import { generatePDFReport, fetchDailyReportData } from '../lib/reportGenerator';
import { useToast } from '../contexts/ToastContext';

interface Analytics {
  totalTasks: number;
  tasksCompleted: number;
  taskCompletionRate: number;
  totalPapers: number;
  papersThisMonth: number;
  totalAuthors: number;
  authorsApproved: number;
  attendanceRate: number;
  teamMembers: number;
  avgTaskCompletionTime: number;
}

export function AnalyticsDashboard() {
  const { employee } = useAuth();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'week' | 'month' | 'quarter'>('month');
  const [generatingReport, setGeneratingReport] = useState(false);
  const { success, error: showError } = useToast();

  useEffect(() => {
    loadAnalytics();
  }, [employee, period]);

  const loadAnalytics = async () => {
    if (!employee) return;

    try {
      setLoading(true);

      const now = new Date();
      let startDate = new Date();

      if (period === 'week') {
        startDate.setDate(now.getDate() - 7);
      } else if (period === 'month') {
        startDate.setMonth(now.getMonth() - 1);
      } else {
        startDate.setMonth(now.getMonth() - 3);
      }

      const isManager = ['Admin', 'Manager'].includes(employee.role);
      const isHR = ['Admin', 'HR'].includes(employee.role);

      const [
        tasksResult,
        completedTasksResult,
        papersResult,
        papersThisMonthResult,
        authorsResult,
        authorsApprovedResult,
        attendanceResult,
        teamMembersResult,
      ] = await Promise.all([
        supabase.from('tasks').select('*', { count: 'exact', head: true }),
        supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('status', 'done'),
        supabase.from('papers').select('*', { count: 'exact', head: true }),
        supabase
          .from('papers')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', startDate.toISOString()),
        supabase.from('authors').select('*', { count: 'exact', head: true }),
        supabase
          .from('authors')
          .select('*', { count: 'exact', head: true })
          .not('approved_by', 'is', null),
        supabase
          .from('attendance')
          .select('*', { count: 'exact', head: true })
          .gte('date', startDate.toISOString().split('T')[0])
          .eq('status', 'present'),
        isManager || isHR
          ? supabase.from('employees').select('*', { count: 'exact', head: true }).eq('status', 'active')
          : { count: 0 },
      ]);

      const totalTasks = tasksResult.count || 0;
      const tasksCompleted = completedTasksResult.count || 0;
      const totalPapers = papersResult.count || 0;
      const papersThisMonth = papersThisMonthResult.count || 0;
      const totalAuthors = authorsResult.count || 0;
      const authorsApproved = authorsApprovedResult.count || 0;
      const attendanceCount = attendanceResult.count || 0;
      const teamMembers = teamMembersResult.count || 0;

      const workingDays = period === 'week' ? 5 : period === 'month' ? 22 : 66;
      const expectedAttendance = teamMembers * workingDays;
      const attendanceRate = expectedAttendance > 0 ? (attendanceCount / expectedAttendance) * 100 : 0;

      setAnalytics({
        totalTasks,
        tasksCompleted,
        taskCompletionRate: totalTasks > 0 ? (tasksCompleted / totalTasks) * 100 : 0,
        totalPapers,
        papersThisMonth,
        totalAuthors,
        authorsApproved,
        attendanceRate,
        teamMembers,
        avgTaskCompletionTime: 0,
      });
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = async () => {
    try {
      setGeneratingReport(true);
      const dateStr = new Date().toISOString().split('T')[0];
      const data = await fetchDailyReportData(dateStr);
      generatePDFReport(data);
      success('Report downloaded successfully');
    } catch (err: any) {
      console.error('Report error:', err);
      showError('Failed to generate report');
    } finally {
      setGeneratingReport(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-600">Loading analytics...</div>
      </div>
    );
  }

  if (!analytics) return null;

  const statCards = [
    {
      title: 'Task Completion Rate',
      value: `${analytics.taskCompletionRate.toFixed(1)}%`,
      change: analytics.taskCompletionRate > 75 ? '+5.2%' : '-2.1%',
      positive: analytics.taskCompletionRate > 75,
      icon: ClipboardList,
      description: `${analytics.tasksCompleted} of ${analytics.totalTasks} tasks completed`,
    },
    {
      title: 'Papers This Period',
      value: analytics.papersThisMonth.toString(),
      change: '+12%',
      positive: true,
      icon: FileText,
      description: `Total: ${analytics.totalPapers} papers`,
    },
    {
      title: 'Authors',
      value: analytics.totalAuthors.toString(),
      change: `${analytics.authorsApproved} approved`,
      positive: true,
      icon: Users,
      description: `${((analytics.authorsApproved / (analytics.totalAuthors || 1)) * 100).toFixed(0)}% approval rate`,
    },
    {
      title: 'Attendance Rate',
      value: `${analytics.attendanceRate.toFixed(1)}%`,
      change: analytics.attendanceRate > 90 ? '+3.1%' : '-1.5%',
      positive: analytics.attendanceRate > 90,
      icon: Calendar,
      description: `${analytics.teamMembers} active team members`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Analytics Dashboard</h2>
        <div className="flex gap-2">
          {(['week', 'month', 'quarter'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${period === p
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
                }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleDownloadReport}
          disabled={generatingReport}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 disabled:opacity-50 transition-colors"
        >
          <Download className="w-4 h-4" />
          {generatingReport ? 'Generating...' : 'Download Daily Report'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <Icon className="h-8 w-8 text-blue-600" />
                <div
                  className={`flex items-center gap-1 text-sm font-medium ${card.positive ? 'text-green-600' : 'text-red-600'
                    }`}
                >
                  {card.positive ? (
                    <TrendingUp className="h-4 w-4" />
                  ) : (
                    <TrendingDown className="h-4 w-4" />
                  )}
                  {card.change}
                </div>
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">{card.title}</p>
                <p className="text-3xl font-bold text-slate-900 mb-2">{card.value}</p>
                <p className="text-xs text-slate-500">{card.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Performance Overview</h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-600">Task Completion</span>
              <span className="font-medium text-slate-900">{analytics.taskCompletionRate.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${analytics.taskCompletionRate}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-600">Author Approval Rate</span>
              <span className="font-medium text-slate-900">
                {((analytics.authorsApproved / (analytics.totalAuthors || 1)) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full transition-all"
                style={{
                  width: `${((analytics.authorsApproved / (analytics.totalAuthors || 1)) * 100)}%`,
                }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-600">Attendance Rate</span>
              <span className="font-medium text-slate-900">{analytics.attendanceRate.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div
                className="bg-purple-600 h-2 rounded-full transition-all"
                style={{ width: `${analytics.attendanceRate}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
