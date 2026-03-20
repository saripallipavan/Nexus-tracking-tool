import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import {
    ClipboardList,
    Clock,
    AlertCircle,
    Users,
    UserCheck,
    PieChart
} from 'lucide-react';
import { Skeleton } from '../ui/Skeleton';

interface DashboardStats {
    deptTasks: number;
    activeTasks: number;
    completedTasks: number;
    pendingApprovals: number;
    teamPresent: number;
    teamAbsent: number;
}



interface AttendanceUser {
    id: string;
    name: string;
    role: string;
    status: 'present' | 'absent';
    clock_in?: string;
}

interface DashboardProps {
    onNavigate?: (view: string) => void;
}

export function ManagerDashboard({ onNavigate }: DashboardProps) {
    const { employee } = useAuth();

    const [stats, setStats] = useState<DashboardStats>({
        deptTasks: 0,
        activeTasks: 0,
        completedTasks: 0,
        pendingApprovals: 0,
        teamPresent: 0,
        teamAbsent: 0,
    });
    const [attendanceList, setAttendanceList] = useState<AttendanceUser[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (employee) {
            loadData();
        }
    }, [employee]);

    const loadData = async () => {
        try {
            // Manager Scope: Department Level
            // 1. Get Department Members
            let deptMemberIds: string[] = [employee!.id];
            if (employee?.department) {
                const { data: members } = await supabase
                    .from('employees')
                    .select('id')
                    .eq('department', employee.department);
                if (members) deptMemberIds = members.map(m => m.id);
            }

            // 2. Stats
            const [
                tasks,    // All dept tasks
                active,   // Active dept tasks
                approvals // Leaves pending approval for dept
            ] = await Promise.all([
                supabase.from('tasks').select('*', { count: 'exact' }).in('assigned_to', deptMemberIds),
                supabase.from('tasks').select('*', { count: 'exact' }).in('assigned_to', deptMemberIds).not('status', 'eq', 'done'),
                supabase.from('leave_requests').select('*', { count: 'exact' }).in('employee_id', deptMemberIds).eq('status', 'pending')
            ]);

            // 3. Department Attendance
            const today = new Date().toISOString().split('T')[0];
            const { data: attendance } = await supabase
                .from('attendance')
                .select('employee_id, clock_in')
                .eq('date', today)
                .in('employee_id', deptMemberIds);

            // Fetch member details
            const { data: memberDetails } = await supabase
                .from('employees')
                .select('id, name, role')
                .in('id', deptMemberIds)
                .neq('id', employee!.id) // Don't show myself in "Team Attendance"
                .eq('status', 'active');

            const presentSet = new Set(attendance?.map(a => a.employee_id));
            const myTeamList: AttendanceUser[] = (memberDetails || []).map(m => ({
                id: m.id,
                name: m.name,
                role: m.role,
                status: presentSet.has(m.id) ? 'present' : 'absent',
                clock_in: attendance?.find(a => a.employee_id === m.id)?.clock_in
            }));

            // Sort present first
            myTeamList.sort((a) => (a.status === 'present' ? -1 : 1));

            setAttendanceList(myTeamList);
            setStats({
                deptTasks: tasks.count || 0,
                activeTasks: active.count || 0,
                completedTasks: (tasks.count || 0) - (active.count || 0),
                pendingApprovals: approvals.count || 0,
                teamPresent: myTeamList.filter(m => m.status === 'present').length,
                teamAbsent: myTeamList.filter(m => m.status === 'absent').length
            });

        } catch (error) {
            console.error('Error loading manager data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Skeleton className="h-64 w-full" />;

    const statCards = [
        { title: 'Department Tasks', value: stats.deptTasks, icon: ClipboardList, color: 'bg-blue-600' },
        { title: 'In Progress', value: stats.activeTasks, icon: Clock, color: 'bg-amber-500' },
        { title: 'Pending Approvals', value: stats.pendingApprovals, icon: AlertCircle, color: 'bg-rose-500' },
        { title: 'Staff Present', value: stats.teamPresent, icon: UserCheck, color: 'bg-emerald-500' },
    ];

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Manager Dashboard</h2>
                <p className="text-slate-600 dark:text-slate-300 mt-1">
                    {employee?.department || 'Department'} Performance & Oversight
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {statCards.map(card => {
                    const Icon = card.icon;
                    return (
                        <div key={card.title} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{card.title}</p>
                                    <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">{card.value}</p>
                                </div>
                                <div className={`${card.color} p-3 rounded-xl`}>
                                    <Icon className="w-6 h-6 text-white" />
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Attendance View */}
                <div className="col-span-2 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">Department Attendance</h3>
                    {attendanceList.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {attendanceList.map(member => (
                                <div key={member.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${member.status === 'present' ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                                            {member.name.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-900 dark:text-white">{member.name}</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{member.role}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className={`px-2 py-1 rounded text-xs font-semibold ${member.status === 'present' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300'}`}>
                                            {member.status.toUpperCase()}
                                        </span>
                                        {member.clock_in && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{new Date(`2000-01-01T${member.clock_in}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-10 text-slate-500 dark:text-slate-400">
                            <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                            <p>No active employees in your department.</p>
                        </div>
                    )}
                </div>

                {/* Quick Actions / Shortcuts */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">Management Actions</h3>
                    <div className="space-y-3">
                        <button onClick={() => onNavigate?.('leaveapprovals')} className="w-full text-left p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-3 transition-colors">
                            <AlertCircle className="w-5 h-5 text-rose-500" />
                            <div>
                                <p className="font-medium text-slate-900 dark:text-white">Review Leave Requests</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{stats.pendingApprovals} pending</p>
                            </div>
                        </button>
                        <button onClick={() => onNavigate?.('teamreviews')} className="w-full text-left p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-3 transition-colors">
                            <PieChart className="w-5 h-5 text-blue-500" />
                            <div>
                                <p className="font-medium text-slate-900 dark:text-white">Performance Reviews</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">View team performance</p>
                            </div>
                        </button>
                        <button onClick={() => onNavigate?.('onboarding')} className="w-full text-left p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-3 transition-colors">
                            <UserCheck className="w-5 h-5 text-purple-500" />
                            <div>
                                <p className="font-medium text-slate-900 dark:text-white">New Onboarding</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Add employees & details</p>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
