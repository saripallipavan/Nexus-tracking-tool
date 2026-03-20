import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import {
    ClipboardList,
    Clock,
    CheckCircle,
    AlertCircle,
    Users
} from 'lucide-react';
import { Skeleton } from '../ui/Skeleton';

interface DashboardStats {
    totalTasks: number;
    activeTasks: number;
    completedTasks: number;
    attendanceMetric: number;
    absentMetric?: number;
    pendingApprovals: number;
    teamMembers: number;
}

interface ActivityItem {
    id: string;
    action: string;
    entity_type: string;
    entity_id: string;
    created_at: string;
    employee?: {
        name: string;
    };
}


interface DashboardProps {
    onNavigate?: (view: string) => void;
}

export function AdminDashboard({ onNavigate }: DashboardProps) {
    // Keep linter happy
    useEffect(() => {
        if (onNavigate) { /* available for future use */ }
    }, [onNavigate]);
    const { employee } = useAuth();

    const [stats, setStats] = useState<DashboardStats>({
        totalTasks: 0,
        activeTasks: 0,
        completedTasks: 0,
        attendanceMetric: 0,
        absentMetric: 0,
        pendingApprovals: 0,
        teamMembers: 0,
    });
    const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (employee) {
            loadDashboardData();
            loadRecentActivity();
        }
    }, [employee]);

    // Combined subscriptions for Admin (Global View)
    useEffect(() => {
        if (!employee) return;

        const activitySubscription = supabase
            .channel('activity_feed')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_log' }, () => loadRecentActivity())
            .subscribe();

        return () => {
            activitySubscription.unsubscribe();
        };
    }, [employee]);

    const loadDashboardData = async () => {
        try {
            // Admin sees GLOBAL stats
            const [
                tasks,
                activeTasks,
                completedTasks
            ] = await Promise.all([
                supabase.from('tasks').select('*', { count: 'exact' }),
                supabase.from('tasks').select('*', { count: 'exact' }).in('status', ['in_progress', 'under_review']),
                supabase.from('tasks').select('*', { count: 'exact' }).eq('status', 'done')
            ]);

            // Attendance Logic for Admin (All Active Employees)
            let attendanceMetric = 0;
            let absentMetric = 0;

            const getLocalDate = () => {
                const d = new Date();
                const year = d.getFullYear();
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };

            const { data: allEmployees } = await supabase
                .from('employees')
                .select('id')
                .neq('id', employee!.id) // Don't show admin themselves in report
                .eq('status', 'active');

            const today = getLocalDate();
            const { data: todaysAttendance } = await supabase
                .from('attendance')
                .select('employee_id')
                .eq('date', today);

            const presentSet = new Set(todaysAttendance?.map(a => a.employee_id));

            attendanceMetric = presentSet.size;
            absentMetric = (allEmployees?.length || 0) - attendanceMetric;

            setStats({
                totalTasks: tasks.count || 0,
                activeTasks: activeTasks.count || 0,
                completedTasks: completedTasks.count || 0,
                attendanceMetric,
                absentMetric,
                pendingApprovals: 0,
                teamMembers: allEmployees?.length || 0,
            });
        } catch (error) {
            console.error('Error loading dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadRecentActivity = async () => {
        try {
            const { data, error } = await supabase
                .from('activity_log')
                .select(`id, action, entity_type, entity_id, created_at, employee:employee_id(name)`)
                .order('created_at', { ascending: false })
                .limit(5);

            if (error) throw error;
            const formattedData = (data || []).map((item: any) => ({
                ...item,
                employee: Array.isArray(item.employee) ? item.employee[0] : item.employee
            }));
            setRecentActivity(formattedData);
        } catch (error) {
            console.error('Error loading activity:', error);
        }
    };

    const getActivityIcon = (action: string) => {
        switch (action.toLowerCase()) {
            case 'create': return 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400';
            case 'update': return 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400';
            case 'delete': return 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400';
            default: return 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400';
        }
    };

    const getActivityText = (activity: ActivityItem) => {
        const name = activity.employee?.name || 'Someone';
        const action = activity.action.toLowerCase();
        const entity = activity.entity_type.replace('_', ' ');
        return `${name} ${action} a ${entity}`;
    };

    if (loading) return <Skeleton className="h-64 w-full" />;

    const statCards = [
        { title: 'Total Tasks', value: stats.totalTasks, icon: ClipboardList, color: 'bg-blue-500' },
        { title: 'Active Tasks', value: stats.activeTasks, icon: Clock, color: 'bg-amber-500' },
        { title: 'Completed Tasks', value: stats.completedTasks, icon: CheckCircle, color: 'bg-emerald-500' },
        { title: 'Staff Present', value: stats.attendanceMetric, icon: Users, color: 'bg-cyan-500' }, // Removed absentMetric sub-label for consistency if it was partial mock or just simplistic
        { title: 'Pending Approvals', value: stats.pendingApprovals, icon: AlertCircle, color: 'bg-rose-500' },
    ];



    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h2>
                <p className="text-slate-600 dark:text-slate-300 mt-1">Global Overview</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {statCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <div key={card.title} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-slate-600 dark:text-slate-400 text-sm font-medium">{card.title}</p>
                                    <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">{card.value}</p>
                                </div>
                                <div className={`${card.color} p-3 rounded-xl`}>
                                    <Icon className="w-6 h-6 text-white" />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>



            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6 mt-6">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Recent Activity</h3>
                <div className="space-y-3">
                    {recentActivity.map(act => (
                        <div key={act.id} className="flex items-center gap-3 p-2 bg-slate-50 dark:bg-slate-700/50 rounded">
                            <div className={`w-2 h-2 rounded-full ${getActivityIcon(act.action).split(' ')[1] === 'text-green-600' ? 'bg-green-600 dark:bg-green-500' : 'bg-blue-600 dark:bg-blue-500'}`}></div>
                            <span className="text-sm text-slate-700 dark:text-slate-300">{getActivityText(act)}</span>
                        </div>
                    ))}
                    {recentActivity.length === 0 && (
                        <p className="text-sm text-slate-500 dark:text-slate-400">No recent activity.</p>
                    )}
                </div>
            </div>
        </div>
    );
}
