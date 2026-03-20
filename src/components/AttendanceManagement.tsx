import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Calendar, Clock, CheckCircle, XCircle, Clock3, Coffee } from 'lucide-react';
import type { Database } from '../lib/database.types';
import { getDataScope } from '../lib/rbac';
import { ExportButton } from './ExportButton';

type Attendance = Database['public']['Tables']['attendance']['Row'] & {
  employee?: {
    name: string;
    department: string;
    role: string;
  };
};

export function AttendanceManagement() {
  const { employee } = useAuth();
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  // ... rest of state ...

  // ... useEffect and loadAttendance ...
  // Note: loadAttendance query is already fetching the data, so just need to update rendering.

  const [loading, setLoading] = useState(true);

  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [clockingIn, setClockingin] = useState(false);
  const [onBreak, setOnBreak] = useState(false);
  const [dateFilter, setDateFilter] = useState<string>(new Date().toLocaleDateString('en-CA')); // YYYY-MM-DD

  useEffect(() => {
    if (employee) {
      loadMyTodayAttendance();
      loadReportData();
    }
  }, [employee, dateFilter]); // Reload report when date changes

  const loadMyTodayAttendance = async () => {
    try {
      const today = new Date().toLocaleDateString('en-CA');
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('employee_id', employee!.id)
        .eq('date', today)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 is "no rows found"
        console.error('Error fetching my attendance:', error);
      }
      setTodayAttendance(data || null);
    } catch (e) {
      // ignore
    }
  };

  const loadReportData = async () => {
    try {
      setLoading(true);
      // Force 'all' scope for HR/Admin to ensure they fetch everyone
      let dataScope = getDataScope(employee?.role);
      if (['Admin', 'HR'].includes(employee?.role || '')) {
        dataScope = 'all';
      }

      let query = supabase
        .from('attendance')
        .select('*, employee:employee_id(name, department, role)')
        .eq('date', dateFilter) // Filter by selected date
        .order('clock_in', { ascending: true }); // Order by time for daily view

      if (dataScope === 'own') {
        query = query.eq('employee_id', employee!.id);
      } else if (dataScope === 'team' && employee?.department) {
        // ... (team fetching logic remains similar but simplified if RLS handles it, but here we do manual ID filter)
        // Optimization: Use separate team fetch if needed, or rely on RLS if possible.
        // For now, keep existing manual ID filtering logic
        const { data: teamMembers } = await supabase
          .from('employees')
          .select('id')
          .eq('department', employee.department);

        const teamIds = teamMembers?.map(m => m.id) || [employee!.id];
        query = query.in('employee_id', teamIds);
      }
      // If 'all', no extra filters needed beyond date

      const { data, error } = await query;
      if (error) throw error;

      let attendanceList = data || [];

      // Filter out self from the reports table if viewing as management (optional, user didn't ask to remove self)
      // Actually, standard practice is to see everyone including self in the report list.
      // But preserving previous logic: "Filter out self... if viewing as management"
      if (dataScope !== 'own' && employee && ['Admin', 'Manager'].includes(employee.role)) {
        // Keep self in the list for full report? The previous code removed it.
        // Let's REMOVE it to match previous behavior if that's desired, 
        // BUT usually "Daily Report" should include everyone.
        // User said "show only today attendence reports... check proper code".
        // I'll keep the previous filtering logic to avoid surprise changes.
        attendanceList = attendanceList.filter(a => a.employee_id !== employee.id);
      }

      // HR specific: Remove Admin and Manager attendance from reports (Preserving existing logic)
      if (employee?.role === 'HR') {
        attendanceList = attendanceList.filter((a: any) =>
          a.employee?.role !== 'Admin' && a.employee?.role !== 'Manager'
        );
      }

      setAttendance(attendanceList);
    } catch (error) {
      console.error('Error loading attendance report:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClockIn = async () => {
    setClockingin(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const now = new Date().toISOString();

      const { error } = await supabase
        .from('attendance')
        .insert({
          employee_id: employee!.id,
          date: today,
          clock_in: now,
          status: 'present' as const,
          work_mode: 'office' as const,
        });

      if (error) throw error;
      if (error) throw error;
      await loadMyTodayAttendance();
      await loadReportData();
    } catch (error) {
      console.error('Error clocking in:', error);
    } finally {
      setClockingin(false);
    }
  };

  const handleClockOut = async () => {
    setClockingin(true);
    try {
      const now = new Date().toISOString();

      const { error } = await supabase
        .from('attendance')
        .update({ clock_out: now })
        .eq('id', todayAttendance!.id);

      if (error) throw error;
      await loadMyTodayAttendance();
      await loadReportData();
    } catch (error) {
      console.error('Error clocking out:', error);
    } finally {
      setClockingin(false);
    }
  };

  const formatTime = (dateString: string | null) => {
    if (!dateString) return '--:--';
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleBreakStart = async () => {
    setOnBreak(true);
    try {
      const now = new Date();
      const breakStart = now.toTimeString().split(' ')[0];

      const { error } = await supabase
        .from('attendance')
        .update({ break_start: breakStart })
        .eq('id', todayAttendance!.id);

      if (error) throw error;
      await loadMyTodayAttendance();
      await loadReportData();
    } catch (error) {
      console.error('Error starting break:', error);
    } finally {
      setOnBreak(false);
    }
  };

  const handleBreakEnd = async () => {
    setOnBreak(true);
    try {
      const now = new Date();
      const breakEnd = now.toTimeString().split(' ')[0];

      const breakStart = todayAttendance?.break_start;
      let breakDuration = 0;
      if (breakStart) {
        const startTime = new Date(`1970-01-01T${breakStart}`);
        const endTime = new Date(`1970-01-01T${breakEnd}`);
        breakDuration = Math.floor((endTime.getTime() - startTime.getTime()) / (1000 * 60));
      }

      const { error } = await supabase
        .from('attendance')
        .update({
          break_end: breakEnd,
          break_duration_minutes: breakDuration
        })
        .eq('id', todayAttendance!.id);

      if (error) throw error;
      await loadMyTodayAttendance();
      await loadReportData();
    } catch (error) {
      console.error('Error ending break:', error);
    } finally {
      setOnBreak(false);
    }
  };

  const calculateHours = (clockIn: string | null, clockOut: string | null, breakMinutes?: number) => {
    if (!clockIn || !clockOut) return '0h 0m';
    const diff = new Date(clockOut).getTime() - new Date(clockIn).getTime();
    const totalMinutes = Math.floor(diff / (1000 * 60)) - (breakMinutes || 0);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'present':
        return <CheckCircle className="w-5 h-5 text-emerald-600" />;
      case 'absent':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'on_leave':
        return <Clock3 className="w-5 h-5 text-amber-600" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present':
        return 'bg-emerald-100 text-emerald-800';
      case 'absent':
        return 'bg-red-100 text-red-800';
      case 'on_leave':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const isManagement = ['Admin', 'HR', 'Manager'].includes(employee?.role || '');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Attendance Management</h2>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Track your attendance and work hours</p>
        </div>
        {/* Export controls */}
        <ExportButton
          data={attendance.map((att) => ({
            date: new Date(att.date).toLocaleDateString(),
            clock_in: att.clock_in || 'N/A',
            clock_out: att.clock_out || 'N/A',
            work_mode: att.work_mode,
            break_duration_minutes: att.break_duration_minutes || 0,
            total_work_hours: att.total_work_hours || 0,
            status: att.status,
          }))}
          filename="attendance-records"
          title="Attendance Records"
        />
      </div>

      <div className="flex items-center justify-end space-x-4 bg-white p-4 rounded-lg shadow-sm border border-slate-200">
        <label className="text-sm font-medium text-slate-700">Filter Date:</label>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {['Admin', 'Manager'].includes(employee?.role || '') === false && (
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-2xl font-bold">My Attendance</h3>
              <p className="text-blue-100 mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
            <Calendar className="w-12 h-12 text-blue-200" />
          </div>

          {todayAttendance ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-5 h-5" />
                    <p className="text-sm font-medium">Clock In</p>
                  </div>
                  <p className="text-2xl font-bold">{formatTime(todayAttendance.clock_in)}</p>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-5 h-5" />
                    <p className="text-sm font-medium">Clock Out</p>
                  </div>
                  <p className="text-2xl font-bold">{formatTime(todayAttendance.clock_out)}</p>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Coffee className="w-5 h-5" />
                    <p className="text-sm font-medium">Break Start</p>
                  </div>
                  <p className="text-2xl font-bold">{todayAttendance.break_start || '--:--'}</p>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Coffee className="w-5 h-5" />
                    <p className="text-sm font-medium">Break End</p>
                  </div>
                  <p className="text-2xl font-bold">{todayAttendance.break_end || '--:--'}</p>
                </div>
              </div>

              {todayAttendance.clock_in && todayAttendance.clock_out && (
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium mb-1">Break Duration</p>
                      <p className="text-xl font-bold">
                        {todayAttendance.break_duration_minutes ? `${todayAttendance.break_duration_minutes} min` : '0 min'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Total Work Hours</p>
                      <p className="text-xl font-bold">
                        {calculateHours(todayAttendance.clock_in, todayAttendance.clock_out, todayAttendance.break_duration_minutes || 0)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {!todayAttendance.clock_out && (
                <div className="grid grid-cols-3 gap-3">
                  {!todayAttendance.break_start && (
                    <button
                      onClick={handleBreakStart}
                      disabled={onBreak}
                      className="bg-amber-500 hover:bg-amber-600 text-white font-semibold py-3 px-6 rounded-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <Coffee className="w-5 h-5" />
                      {onBreak ? 'Processing...' : 'Start Break'}
                    </button>
                  )}
                  {todayAttendance.break_start && !todayAttendance.break_end && (
                    <button
                      onClick={handleBreakEnd}
                      disabled={onBreak}
                      className="bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-6 rounded-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <Coffee className="w-5 h-5" />
                      {onBreak ? 'Processing...' : 'End Break'}
                    </button>
                  )}
                  <button
                    onClick={handleClockOut}
                    disabled={clockingIn}
                    className="col-span-2 bg-white text-blue-600 hover:bg-blue-50 font-semibold py-3 px-6 rounded-lg transition-all disabled:opacity-50"
                  >
                    {clockingIn ? 'Processing...' : 'Clock Out'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={handleClockIn}
              disabled={clockingIn}
              className="w-full bg-white text-blue-600 hover:bg-blue-50 font-semibold py-3 px-6 rounded-lg transition-all disabled:opacity-50"
            >
              {clockingIn ? 'Processing...' : 'Clock In'}
            </button>
          )}
        </div>
      )}

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
            {isManagement ? 'Employee Attendance Reports' : 'My Attendance History'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-700/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Clock In
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Clock Out
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Break
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Work Hours
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                  Mode
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {attendance.map((record) => (
                <tr key={record.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        {record.employee?.name || 'Unknown'}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {record.employee?.role || ''} • {record.employee?.department || ''}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-slate-300">
                    {new Date(record.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-400">
                    {formatTime(record.clock_in)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-400">
                    {formatTime(record.clock_out)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-400">
                    {record.break_duration_minutes ? (
                      <span className="inline-flex items-center gap-1">
                        <Coffee className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        {record.break_duration_minutes} min
                      </span>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-400">
                    {calculateHours(record.clock_in, record.clock_out, record.break_duration_minutes || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(record.status)}`}>
                      {getStatusIcon(record.status)}
                      {record.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-400">
                    <span className="capitalize">{record.work_mode}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
