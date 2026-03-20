import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import {
    ClipboardList,
    Clock,
    CheckCircle,
    Users,
    UserX,
    Activity,
    Calendar,
    Award
} from 'lucide-react';
import { Skeleton } from '../ui/Skeleton';

interface DashboardStats {
    totalTasks: number;
    activeTasks: number;
    completedTasks: number;
    attendanceMetric: number;
    absentMetric?: number;
}

interface ActivityItem {
    id: string;
    action: string;
    entity_type: string;
    created_at: string;
    employee?: { name: string };
}

interface AttendanceUser {
    id: string;
    name: string;
    status: 'present' | 'absent';
    clock_in?: string;
    role: string;
}

interface DashboardProps {
    onNavigate?: (view: string) => void;
}

export function TeamLeadDashboard({ onNavigate }: DashboardProps) {
    const { employee } = useAuth();

    const [stats, setStats] = useState<DashboardStats>({
        totalTasks: 0,
        activeTasks: 0,
        completedTasks: 0,
        attendanceMetric: 0,
        absentMetric: 0,
    });
    const [teamAttendance, setTeamAttendance] = useState<AttendanceUser[]>([]);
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

            // 1. My Personal Stats (Tasks assigned to me or by me? Let's show Team stats or personal?)
            // Usually Team Lead wants to know about Team's active tasks.
            // But let's stick to simple "Active Tasks" (assigned to ANYONE in my team) for "Team Lead" view
            // OR keep it personal. The previous code was personal.
            // Let's make it Team-oriented: "Team Pending Tasks" ??
            // For now, let's keep personal + team attendance.

            const [
                tasks,
                activeTasks,
                completedTasks,
            ] = await Promise.all([
                supabase.from('tasks').select('*', { count: 'exact' }).eq('assigned_to', employee.id), // Personal tasks
                supabase.from('tasks').select('*', { count: 'exact' }).eq('assigned_to', employee.id).in('status', ['in_progress', 'under_review']),
                supabase.from('tasks').select('*', { count: 'exact' }).eq('assigned_to', employee.id).eq('status', 'done'),
            ]);

            // 2. Team Attendance (If department is set)
            let presentCount = 0;
            let absentCount = 0;
            let teamList: AttendanceUser[] = [];
            let teamIds: string[] = [];

            if (employee?.department) {
                const { data: teamMembers } = await supabase
                    .from('employees')
                    .select('id, name, role')
                    .eq('department', employee.department)
                    .neq('id', employee.id) // Don't include self
                    .eq('status', 'active');

                if (teamMembers && teamMembers.length > 0) {
                    teamIds = teamMembers.map(m => m.id);
                    const today = new Date().toISOString().split('T')[0];
                    const { data: attendance } = await supabase
                        .from('attendance')
                        .select('employee_id, clock_in')
                        .eq('date', today)
                        .in('employee_id', teamIds);

                    const presentSet = new Set(attendance?.map(a => a.employee_id));

                    teamList = teamMembers.map(m => ({
                        id: m.id,
                        name: m.name,
                        role: m.role,
                        status: presentSet.has(m.id) ? 'present' : 'absent',
                        clock_in: attendance?.find(a => a.employee_id === m.id)?.clock_in
                    }));

                    // Sort: Present first
                    teamList.sort((a, b) => {
                        if (a.status === b.status) return 0;
                        return a.status === 'present' ? -1 : 1;
                    });

                    presentCount = teamList.filter(t => t.status === 'present').length;
                    absentCount = teamList.filter(t => t.status === 'absent').length;
                }
            }

            setTeamAttendance(teamList);
            setStats({
                totalTasks: tasks.count || 0,
                activeTasks: activeTasks.count || 0,
                completedTasks: completedTasks.count || 0,
                attendanceMetric: presentCount,
                absentMetric: absentCount,
            });

            // 3. Recent Team Activity
            // Fetch activity for team members
            if (teamIds.length > 0) {
                const { data: activity } = await supabase
                    .from('activity_log')
                    .select(`id, action, entity_type, created_at, employee:employee_id(name)`)
                    .in('employee_id', teamIds)
                    .order('created_at', { ascending: false })
                    .limit(5);

                const formattedActivity = (activity || []).map((item: any) => ({
                    ...item,
                    employee: Array.isArray(item.employee) ? item.employee[0] : item.employee
                }));
                setRecentActivity(formattedActivity);
            } else {
                // Fallback to own activity if no team
                const { data: activity } = await supabase
                    .from('activity_log')
                    .select(`id, action, entity_type, created_at`)
                    .eq('employee_id', employee.id)
                    .order('created_at', { ascending: false })
                    .limit(5);
                setRecentActivity((activity || []).map(a => ({ ...a, employee: { name: 'You' } })));
            }

        } catch (error) {
            console.error('Error loading team lead data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Skeleton className="h-64 w-full" />;

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Team Lead Dashboard</h2>
                <p className="text-slate-600 dark:text-slate-300 mt-1">
                    {employee?.department ? `${employee.department} Team Overview` : 'My Overview'}
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6 border border-slate-200 dark:border-slate-700">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">My Active Tasks</p>
                            <p className="text-2xl font-bold mt-1 text-slate-900 dark:text-white">{stats.activeTasks}</p>
                        </div>
                        <div className="bg-amber-500 p-2 rounded-lg"><Clock className="w-5 h-5 text-white" /></div>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6 border border-slate-200 dark:border-slate-700">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Team Reviews</p>
                            <p className="text-2xl font-bold mt-1 text-slate-900 dark:text-white">View</p>
                        </div>
                        <div className="bg-emerald-500 p-2 rounded-lg"><CheckCircle className="w-5 h-5 text-white" /></div>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6 border border-slate-200 dark:border-slate-700">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Team Present</p>
                            <p className="text-2xl font-bold mt-1 text-slate-900 dark:text-white">{stats.attendanceMetric}</p>
                        </div>
                        <div className="bg-cyan-500 p-2 rounded-lg"><Users className="w-5 h-5 text-white" /></div>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6 border border-slate-200 dark:border-slate-700">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Team Absent</p>
                            <p className="text-2xl font-bold mt-1 text-slate-900 dark:text-white">{stats.absentMetric}</p>
                        </div>
                        <div className="bg-rose-500 p-2 rounded-lg"><UserX className="w-5 h-5 text-white" /></div>
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Quick Team Actions</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <button
                        onClick={() => onNavigate?.('tasks')}
                        className="p-4 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 rounded-xl transition-colors text-left"
                    >
                        <ClipboardList className="w-6 h-6 text-indigo-600 dark:text-indigo-400 mb-2" />
                        <p className="font-medium text-indigo-900 dark:text-indigo-300">Assign Tasks</p>
                    </button>
                    <button
                        onClick={() => onNavigate?.('teamreviews')}
                        className="p-4 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 rounded-xl transition-colors text-left"
                    >
                        <Award className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mb-2" />
                        <p className="font-medium text-emerald-900 dark:text-emerald-300">Give Reviews</p>
                    </button>
                    <button
                        onClick={() => onNavigate?.('calendarview')}
                        className="p-4 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-xl transition-colors text-left"
                    >
                        <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-2" />
                        <p className="font-medium text-blue-900 dark:text-blue-300">View Calendars</p>
                    </button>
                    <button
                        onClick={() => onNavigate?.('dailyworklog')}
                        className="p-4 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/30 rounded-xl transition-colors text-left"
                    >
                        <Activity className="w-6 h-6 text-amber-600 dark:text-amber-400 mb-2" />
                        <p className="font-medium text-amber-900 dark:text-amber-300">Check Work Logs</p>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Team Attendance List */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">Team Attendance Today</h3>
                    {teamAttendance.length > 0 ? (
                        <div className="space-y-3">
                            {teamAttendance.map(member => (
                                <div key={member.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white ${member.status === 'present' ? 'bg-green-500' : 'bg-red-500'}`}>
                                            {member.name.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-slate-900 dark:text-white">{member.name}</p>
                                            <p className="text-xs text-slate-500">{member.role} • {member.status}</p>
                                        </div>
                                    </div>
                                    {member.status === 'present' && (
                                        <span className="text-xs font-mono text-slate-500">
                                            {member.clock_in ? new Date(`2000-01-01T${member.clock_in}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'In'}
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-slate-500 dark:text-slate-400 text-sm">No team members found in your department.</p>
                    )}
                </div>

                {/* Recent Activity */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">Recent Team Activity</h3>
                    <div className="space-y-3">
                        {recentActivity.length > 0 ? (
                            recentActivity.map(act => (
                                <div key={act.id} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                                    <Activity className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                                    <div>
                                        <p className="text-sm text-slate-900 dark:text-white">
                                            <span className="font-semibold">{act.employee?.name}</span> {act.action} {act.entity_type}
                                        </p>
                                        <p className="text-xs text-slate-500">{new Date(act.created_at).toLocaleDateString()}</p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p className="text-slate-500 dark:text-slate-400 text-sm">No recent activity.</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
