import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import {
    FileText,
    Calendar,
    Clock,
    DollarSign,
    Briefcase,
    CheckCircle,
    Activity
} from 'lucide-react';

interface EmployeeStats {
    totalTasks: number;
    activeTasks: number;
    completedTasks: number;
    totalPapers: number;
    paymentsPending: number;
    paymentsPaid: number;
    totalPaymentAmount: number;
    attendanceMetric: number;
}

interface ActivityItem {
    id: string;
    action: string;
    entity_type: string;
    created_at: string;
}

interface UpcomingTask {
    id: string;
    title: string;
    deadline: string;
    priority: string;
    status: string;
}

interface EmployeeDashboardProps {
    onNavigate?: (view: string) => void;
}

export function EmployeeDashboard({ onNavigate }: EmployeeDashboardProps) {
    const { employee } = useAuth();
    const [stats, setStats] = useState<EmployeeStats>({
        totalTasks: 0,
        activeTasks: 0,
        completedTasks: 0,
        totalPapers: 0,
        paymentsPending: 0,
        paymentsPaid: 0,
        totalPaymentAmount: 0,
        attendanceMetric: 0
    });
    const [upcomingTasks, setUpcomingTasks] = useState<UpcomingTask[]>([]);
    const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (employee) {
            loadData();
        }
    }, [employee]);

    const loadData = async () => {
        try {
            if (!employee) return;

            // 1. Tasks
            const tasksPromise = supabase
                .from('tasks')
                .select('*', { count: 'exact' })
                .eq('assigned_to', employee.id);

            const activeTasksPromise = supabase
                .from('tasks')
                .select('*', { count: 'exact' })
                .eq('assigned_to', employee.id)
                .in('status', ['in_progress', 'under_review']);

            const completedTasksPromise = supabase
                .from('tasks')
                .select('*', { count: 'exact' })
                .eq('assigned_to', employee.id)
                .eq('status', 'done');

            // 2. Papers
            const papersPromise = supabase
                .from('papers')
                .select('*', { count: 'exact' })
                .eq('created_by', employee.id);

            // 3. Payments
            const paymentsPendingPromise = supabase
                .from('papers')
                .select('*', { count: 'exact' })
                .eq('created_by', employee.id)
                .eq('payment_status', 'pending');

            const paymentsPaidPromise = supabase
                .from('papers')
                .select('*', { count: 'exact' })
                .eq('created_by', employee.id)
                .eq('payment_status', 'paid');

            const totalPaymentPromise = supabase
                .from('papers')
                .select('payment_amount')
                .eq('created_by', employee.id)
                .eq('payment_status', 'paid');

            // 4. Attendance (Month)
            const startOfMonth = new Date();
            startOfMonth.setDate(1);
            const startOfMonthStr = startOfMonth.toISOString().split('T')[0];
            const attendancePromise = supabase
                .from('attendance')
                .select('*', { count: 'exact' })
                .eq('employee_id', employee.id)
                .gte('date', startOfMonthStr);

            // 5. Recent Activity
            const activityPromise = supabase
                .from('activity_log')
                .select('id, action, entity_type, created_at')
                .eq('employee_id', employee.id)
                .order('created_at', { ascending: false })
                .limit(5);

            const [
                tasks, activeTasks, completedTasks, papers,
                paymentsPending, paymentsPaid, totalPayments, attendance, activity
            ] = await Promise.all([
                tasksPromise, activeTasksPromise, completedTasksPromise, papersPromise,
                paymentsPendingPromise, paymentsPaidPromise, totalPaymentPromise, attendancePromise, activityPromise
            ]);

            const totalAmount = (totalPayments.data || []).reduce((sum, p) => sum + (Number(p.payment_amount) || 0), 0);

            setStats({
                totalTasks: tasks.count || 0,
                activeTasks: activeTasks.count || 0,
                completedTasks: completedTasks.count || 0,
                totalPapers: papers.count || 0,
                paymentsPending: paymentsPending.count || 0,
                paymentsPaid: paymentsPaid.count || 0,
                totalPaymentAmount: totalAmount,
                attendanceMetric: attendance.count || 0
            });

            if (activity.data) setRecentActivity(activity.data);

            // 6. Upcoming Tasks
            const { data: upcoming } = await supabase
                .from('tasks')
                .select('id, title, deadline, priority, status')
                .eq('assigned_to', employee.id)
                .not('status', 'eq', 'done')
                .gte('deadline', new Date().toISOString())
                .order('deadline', { ascending: true })
                .limit(3);

            setUpcomingTasks(upcoming || []);

        } catch (error) {
            console.error('Error loading employee dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    const statCards = [
        {
            title: 'Active Tasks',
            value: stats.activeTasks,
            icon: Clock,
            color: 'bg-amber-500',
            subtitle: `${stats.completedTasks} completed`
        },
        {
            title: 'My Papers',
            value: stats.totalPapers,
            icon: FileText,
            color: 'bg-violet-500',
            subtitle: 'Research work'
        },
        {
            title: 'Earnings',
            value: `$${stats.totalPaymentAmount.toFixed(0)}`,
            icon: DollarSign,
            color: 'bg-green-500',
            subtitle: `${stats.paymentsPending} pending`
        },
        {
            title: 'Days Present',
            value: stats.attendanceMetric,
            icon: Calendar,
            color: 'bg-blue-500',
            subtitle: 'This month'
        }
    ];

    const getPriorityColor = (p: string) => {
        switch (p) {
            case 'high': return 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20';
            case 'medium': return 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20';
            case 'low': return 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20';
            default: return 'text-slate-600 dark:text-slate-400';
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Employee Dashboard</h2>
                <p className="text-slate-600 dark:text-slate-300 mt-1">Overview of your work and performance</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {statCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <div key={card.title} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-slate-600 dark:text-slate-400 text-sm font-medium">{card.title}</p>
                                    <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{card.value}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">{card.subtitle}</p>
                                </div>
                                <div className={`${card.color} p-3 rounded-xl`}>
                                    <Icon className="w-6 h-6 text-white" />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Activity */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Your Recent Activity</h3>
                    <div className="space-y-4">
                        {recentActivity.length > 0 ? (
                            recentActivity.map(act => (
                                <div key={act.id} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                                    <Activity className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                                    <div>
                                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                                            You {act.action} a {act.entity_type}
                                        </p>
                                        <p className="text-xs text-slate-500">{new Date(act.created_at).toLocaleDateString()}</p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p className="text-slate-500 dark:text-slate-400 text-sm">No recent activity found.</p>
                        )}
                    </div>
                </div>

                {/* Quick Actions & Upcoming Tasks Combined Column */}
                <div className="space-y-6">
                    {/* Quick Actions */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Quick Actions</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => onNavigate?.('dailyworklog')}
                                className="p-4 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-xl transition-colors text-left"
                            >
                                <FileText className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-2" />
                                <p className="font-medium text-blue-900 dark:text-blue-300">Daily Log</p>
                            </button>
                            <button
                                onClick={() => onNavigate?.('papers')}
                                className="p-4 bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/30 rounded-xl transition-colors text-left"
                            >
                                <Briefcase className="w-6 h-6 text-purple-600 dark:text-purple-400 mb-2" />
                                <p className="font-medium text-purple-900 dark:text-purple-300">Submit Paper</p>
                            </button>
                            <button
                                onClick={() => onNavigate?.('tasks')}
                                className="p-4 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 rounded-xl transition-colors text-left"
                            >
                                <CheckCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mb-2" />
                                <p className="font-medium text-emerald-900 dark:text-emerald-300">View Tasks</p>
                            </button>
                        </div>
                    </div>

                    {/* Upcoming Tasks */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Upcoming Deadlines</h3>
                        {upcomingTasks.length > 0 ? (
                            <div className="space-y-3">
                                {upcomingTasks.map((task) => (
                                    <div key={task.id} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                                        <Clock className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{task.title}</p>
                                            <p className="text-xs text-slate-500">Due: {new Date(task.deadline).toLocaleDateString()}</p>
                                        </div>
                                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${getPriorityColor(task.priority)}`}>
                                            {task.priority}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                                <p>No upcoming deadlines</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
