import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

import {
    BookOpen,
    CheckCircle,
    Calendar,
    Target,
    Activity
} from 'lucide-react';

interface InternStats {
    assignedTasks: number;
    completedTasks: number;
    attendanceRate: number;
    learningModules: number;
}

interface ActivityItem {
    id: string;
    action: string;
    entity_type: string;
    created_at: string;
}

interface InternDashboardProps {
    onNavigate?: (view: string) => void;
}

export function InternDashboard({ onNavigate }: InternDashboardProps) {
    const { employee } = useAuth();
    const [stats, setStats] = useState<InternStats>({
        assignedTasks: 0,
        completedTasks: 0,
        attendanceRate: 0,
        learningModules: 0,
    });
    const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (employee) {
            loadData();
        } else {
            setLoading(false);
        }
    }, [employee]);

    const loadData = async () => {
        try {
            const tasks = await supabase
                .from('tasks')
                .select('*', { count: 'exact', head: true })
                .eq('assigned_to', employee!.id);

            const completedTasks = await supabase
                .from('tasks')
                .select('*', { count: 'exact', head: true })
                .eq('assigned_to', employee!.id)
                .eq('status', 'done');

            // Personal Attendance for stats
            // Calculate rate based on this month
            const startOfMonth = new Date();
            startOfMonth.setDate(1);
            const startOfMonthStr = startOfMonth.toISOString().split('T')[0];

            const attendance = await supabase
                .from('attendance')
                .select('*', { count: 'exact', head: true })
                .eq('employee_id', employee!.id)
                .gte('date', startOfMonthStr)
                .eq('status', 'present');

            // Simple Calculation: Present Days / Days so far in month (excluding weekends roughly?)
            // Just displaying count for now or a simple rate if we knew working days.
            // Let's just show "Days Present" instead of rate to be accurate
            const presentCount = attendance.count || 0;

            setStats({
                assignedTasks: tasks.count || 0,
                completedTasks: completedTasks.count || 0,
                attendanceRate: presentCount,
                learningModules: 0,
            });

            // Load personal activity
            const { data: activity } = await supabase
                .from('activity_log')
                .select('id, action, entity_type, created_at')
                .eq('employee_id', employee!.id)
                .order('created_at', { ascending: false })
                .limit(5);

            if (activity) setRecentActivity(activity);

        } catch (error) {
            console.error('Error loading intern data:', error);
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
            title: 'Assigned Tasks',
            value: stats.assignedTasks,
            icon: Target,
            color: 'bg-indigo-500',
            subtitle: 'Total assignments'
        },
        {
            title: 'Completed',
            value: stats.completedTasks,
            icon: CheckCircle,
            color: 'bg-emerald-500',
            subtitle: 'Tasks finished'
        },
        {
            title: 'Days Present', // Changed from Rate to Count for clarity
            value: stats.attendanceRate,
            icon: Calendar,
            color: 'bg-blue-500',
            subtitle: 'This month'
        },
        {
            title: 'Learning Modules',
            value: stats.learningModules,
            icon: BookOpen,
            color: 'bg-violet-500',
            subtitle: 'Assigned readings'
        }
    ];

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Intern Dashboard</h2>
                <p className="text-slate-600 dark:text-slate-300 mt-1">Your learning and work progress</p>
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

                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Quick Actions</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            onClick={() => onNavigate?.('dailyworklog')}
                            className="p-4 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 rounded-xl transition-colors text-left"
                        >
                            <BookOpen className="w-6 h-6 text-indigo-600 dark:text-indigo-400 mb-2" />
                            <p className="font-medium text-indigo-900 dark:text-indigo-300">Log Work</p>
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
            </div>
        </div>
    );
}
