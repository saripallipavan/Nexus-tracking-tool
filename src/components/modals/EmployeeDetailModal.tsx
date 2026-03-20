import { useState, useEffect } from 'react';
import { X, Edit2, Trash2, Mail, Phone, Calendar, Briefcase, MapPin, CheckCircle, Clock, UserMinus, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import type { Database } from '../../lib/database.types';

type Employee = Database['public']['Tables']['employees']['Row'];
type Task = Database['public']['Tables']['tasks']['Row'];
type Paper = Database['public']['Tables']['papers']['Row'];
type Attendance = Database['public']['Tables']['attendance']['Row'];

interface EmployeeDetailModalProps {
  employee: Employee;
  onClose: () => void;
  onUpdate: () => void;
}

export function EmployeeDetailModal({ employee: selectedEmployee, onClose, onUpdate }: EmployeeDetailModalProps) {
  const { employee: currentUser } = useAuth();
  const { success, error: showError } = useToast();
  const [activeTab, setActiveTab] = useState<'details' | 'tasks' | 'papers' | 'attendance'>('details');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [papers, setPapers] = useState<Paper[]>([]);

  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [workLogs, setWorkLogs] = useState<any[]>([]); // New state for work logs
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    totalPapers: 0,
    attendanceCount: 0
  });
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: selectedEmployee.name,
    email: selectedEmployee.email,
    phone: selectedEmployee.phone || '',
    department: selectedEmployee.department || '',
    role: selectedEmployee.role,
    status: selectedEmployee.status,
  });

  const [currentMonth, setCurrentMonth] = useState(new Date());

  const canEditDelete = currentUser?.role === 'Admin' || (currentUser?.role === 'Team Lead' && selectedEmployee.role !== 'Admin');

  useEffect(() => {
    loadStats();
    if (activeTab === 'tasks') {
      loadTasks();
    } else if (activeTab === 'papers') {
      loadPapers();
    } else if (activeTab === 'attendance') {
      loadAttendance();
    }
  }, [activeTab, selectedEmployee.id, currentMonth]); // Added currentMonth dependency

  const loadStats = async () => {
    try {
      const [tasksResult, completedTasksResult, papersResult, attendanceResult] = await Promise.all([
        supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('assigned_to', selectedEmployee.id),
        supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('assigned_to', selectedEmployee.id).eq('status', 'done'),
        supabase.from('papers').select('*', { count: 'exact', head: true }).eq('created_by', selectedEmployee.id),
        supabase.from('attendance').select('*', { count: 'exact', head: true }).eq('employee_id', selectedEmployee.id)
      ]);

      setStats({
        totalTasks: tasksResult.count || 0,
        completedTasks: completedTasksResult.count || 0,
        totalPapers: papersResult.count || 0,
        attendanceCount: attendanceResult.count || 0
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadTasks = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('assigned_to', selectedEmployee.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTasks(data || []);
    } catch (error) {
      console.error('Error loading tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPapers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('papers')
        .select('*')
        .eq('created_by', selectedEmployee.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPapers(data || []);
    } catch (error) {
      console.error('Error loading papers:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAttendance = async () => {
    try {
      setLoading(true);
      const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

      const fetchStart = new Date(startOfMonth); fetchStart.setDate(fetchStart.getDate() - 7);
      const fetchEnd = new Date(endOfMonth); fetchEnd.setDate(fetchEnd.getDate() + 7);

      const [attendanceResult, workLogsResult] = await Promise.all([
        supabase
          .from('attendance')
          .select('*')
          .eq('employee_id', selectedEmployee.id)
          .gte('date', fetchStart.toISOString().split('T')[0])
          .lte('date', fetchEnd.toISOString().split('T')[0])
          .order('date', { ascending: false }),
        supabase
          .from('daily_work_logs')
          .select('*')
          .eq('employee_id', selectedEmployee.id)
          .gte('date', fetchStart.toISOString().split('T')[0])
          .lte('date', fetchEnd.toISOString().split('T')[0])
      ]);

      if (attendanceResult.error) throw attendanceResult.error;
      if (workLogsResult.error) throw workLogsResult.error;

      setAttendance(attendanceResult.data || []);
      setWorkLogs(workLogsResult.data || []);
    } catch (error) {
      console.error('Error loading attendance & work logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    try {
      setLoading(true);
      const { error } = await supabase
        .from('employees')
        .update(editFormData)
        .eq('id', selectedEmployee.id);

      if (error) throw error;

      success('Employee updated successfully');
      setIsEditing(false);
      onUpdate();
    } catch (error: any) {
      showError(error.message || 'Failed to update employee');
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirm(`Are you sure you want to deactivate ${selectedEmployee.name}? They will be marked as 'Exited' and lose access.`)) {
      return;
    }

    try {
      setLoading(true);
      const { error } = await supabase
        .from('employees')
        .update({ status: 'exited' })
        .eq('id', selectedEmployee.id);

      if (error) throw error;

      success('Employee deactivated successfully');
      onUpdate();
      onClose();
    } catch (error: any) {
      showError(error.message || 'Failed to deactivate employee');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to permanently delete ${selectedEmployee.name}? This action cannot be undone.`)) {
      return;
    }

    try {
      setLoading(true);
      const { error } = await supabase
        .from('employees')
        .delete()
        .eq('id', selectedEmployee.id);

      if (error) throw error;

      success('Employee deleted successfully');
      onUpdate();
      onClose();
    } catch (error: any) {
      console.error('Delete error:', error);
      if (error.code === '23503') { // Foreign key violation
        if (confirm('Cannot delete employee because they have associated records (tasks, papers, etc.). Would you like to deactivate them instead?')) {
          await handleDeactivate();
        }
      } else {
        showError(error.message || 'Failed to delete employee');
      }
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800';
      case 'not_started':
        return 'bg-slate-100 text-slate-800';
      case 'on_hold':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  // Calendar Helpers
  const getDaysInMonth = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const date = new Date(year, month, 1);
    const days = [];

    // Previous Month padding
    const firstDayIndex = date.getDay(); // 0 is Sunday
    for (let i = firstDayIndex; i > 0; i--) {
      const prevDate = new Date(year, month, 1 - i);
      days.push({ date: prevDate, isCurrentMonth: false });
    }

    // Current Month
    while (date.getMonth() === month) {
      days.push({ date: new Date(date), isCurrentMonth: true });
      date.setDate(date.getDate() + 1);
    }

    // Next Month padding
    const lastDayIndex = new Date(year, month + 1, 0).getDay();
    const remainingDays = 6 - lastDayIndex;
    for (let i = 1; i <= remainingDays; i++) {
      const nextDate = new Date(year, month + 1, i);
      days.push({ date: nextDate, isCurrentMonth: false });
    }

    return days;
  };

  const getAttendanceForDate = (date: Date) => {
    // Format date as YYYY-MM-DD local
    // BE CAREFUL with timezones.
    // Ideally compare strings.
    const dateStr = date.toLocaleDateString('en-CA'); // YYYY-MM-DD format
    return attendance.find(a => a.date === dateStr);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl max-w-5xl w-full my-8">
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div>
            <h3 className="text-2xl font-bold text-slate-900">{selectedEmployee.name}</h3>
            <p className="text-slate-600 mt-1">{selectedEmployee.role} - {selectedEmployee.department || 'No Department'}</p>
          </div>
          <div className="flex items-center gap-2">
            {canEditDelete && !isEditing && (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  title="Edit Employee"
                >
                  <Edit2 className="w-5 h-5" />
                </button>
                <button
                  onClick={handleDeactivate}
                  className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                  title="Deactivate Employee"
                  disabled={loading}
                >
                  <UserMinus className="w-5 h-5" />
                </button>
                <button
                  onClick={handleDelete}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Delete Employee"
                  disabled={loading}
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="border-b border-slate-200">
          <div className="flex gap-4 px-6">
            {['details', 'tasks', 'papers', 'attendance'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`py-3 px-4 font-medium border-b-2 transition-colors capitalize ${activeTab === tab
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {activeTab === 'details' && (
            <div className="space-y-6">
              {isEditing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Name</label>
                      <input
                        type="text"
                        value={editFormData.name}
                        onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
                      <input
                        type="email"
                        value={editFormData.email}
                        onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Phone</label>
                      <input
                        type="tel"
                        value={editFormData.phone}
                        onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Department</label>
                      <input
                        type="text"
                        value={editFormData.department}
                        onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Role</label>
                      <select
                        value={editFormData.role}
                        onChange={(e) => setEditFormData({ ...editFormData, role: e.target.value as any })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Employee">Employee</option>
                        <option value="Intern">Intern</option>
                        <option value="Team Lead">Team Lead</option>
                        <option value="Manager">Manager</option>
                        <option value="HR">HR</option>
                        {currentUser?.role === 'Admin' && <option value="Admin">Admin</option>}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
                      <select
                        value={editFormData.status}
                        onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as any })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => setIsEditing(false)}
                      className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleUpdate}
                      disabled={loading}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg">
                      <Mail className="w-5 h-5 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-500">Email</p>
                        <p className="text-sm font-medium text-slate-900">{selectedEmployee.email}</p>
                      </div>
                    </div>
                    {selectedEmployee.phone && (
                      <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg">
                        <Phone className="w-5 h-5 text-slate-400" />
                        <div>
                          <p className="text-xs text-slate-500">Phone</p>
                          <p className="text-sm font-medium text-slate-900">{selectedEmployee.phone}</p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg">
                      <Briefcase className="w-5 h-5 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-500">Role</p>
                        <p className="text-sm font-medium text-slate-900">{selectedEmployee.role}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {selectedEmployee.department && (
                      <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg">
                        <MapPin className="w-5 h-5 text-slate-400" />
                        <div>
                          <p className="text-xs text-slate-500">Department</p>
                          <p className="text-sm font-medium text-slate-900">{selectedEmployee.department}</p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg">
                      <Calendar className="w-5 h-5 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-500">Joined</p>
                        <p className="text-sm font-medium text-slate-900">
                          {new Date(selectedEmployee.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg">
                      <CheckCircle className="w-5 h-5 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-500">Status</p>
                        <p className="text-sm font-medium text-slate-900 capitalize">{selectedEmployee.status}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-6 border-t border-slate-200">
                    <h4 className="text-sm font-semibold text-slate-900 mb-4">Statistics Overview</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <CheckCircle className="w-5 h-5 text-blue-600" />
                          <p className="text-xs font-medium text-blue-900">Total Tasks</p>
                        </div>
                        <p className="text-2xl font-bold text-blue-900">{stats.totalTasks}</p>
                      </div>
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <CheckCircle className="w-5 h-5 text-green-600" />
                          <p className="text-xs font-medium text-green-900">Completed</p>
                        </div>
                        <p className="text-2xl font-bold text-green-900">{stats.completedTasks}</p>
                      </div>
                      <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Briefcase className="w-5 h-5 text-purple-600" />
                          <p className="text-xs font-medium text-purple-900">Papers</p>
                        </div>
                        <p className="text-2xl font-bold text-purple-900">{stats.totalPapers}</p>
                      </div>
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="w-5 h-5 text-amber-600" />
                          <p className="text-xs font-medium text-amber-900">Attendance</p>
                        </div>
                        <p className="text-2xl font-bold text-amber-900">{stats.attendanceCount}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'tasks' && (
            <div className="space-y-4">
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : tasks.length === 0 ? (
                <div className="text-center py-8 text-slate-600">
                  No tasks assigned to this employee
                </div>
              ) : (
                tasks.map((task) => (
                  <div key={task.id} className="p-4 border border-slate-200 rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold text-slate-900">{task.title}</h4>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(task.status)}`}>
                          {task.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                    {task.description && (
                      <p className="text-sm text-slate-600 mb-2">{task.description}</p>
                    )}
                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span className="capitalize">{task.type.replace('_', ' ')}</span>
                      {task.deadline && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Due: {new Date(task.deadline).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'papers' && (
            <div className="space-y-4">
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : papers.length === 0 ? (
                <div className="text-center py-8 text-slate-600">
                  No papers created by this employee
                </div>
              ) : (
                papers.map((paper) => (
                  <div key={paper.id} className="p-4 border border-slate-200 rounded-lg hover:shadow-md transition-shadow">
                    <h4 className="font-semibold text-slate-900 mb-2">{paper.title}</h4>
                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span className="capitalize">{paper.type.replace('_', ' ')}</span>
                      {paper.subject_area && <span>{paper.subject_area}</span>}
                      <span>Created: {new Date(paper.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-semibold text-slate-900">
                  {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h4>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                    className="p-1 hover:bg-slate-100 rounded-full"
                  >
                    <ChevronLeft className="w-5 h-5 text-slate-600" />
                  </button>
                  <button
                    onClick={() => setCurrentMonth(new Date())}
                    className="px-2 py-1 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100"
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                    className="p-1 hover:bg-slate-100 rounded-full"
                  >
                    <ChevronRight className="w-5 h-5 text-slate-600" />
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                      <div key={day} className="py-2 text-center text-xs font-semibold text-slate-600">
                        {day}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 bg-slate-200 gap-px">
                    {getDaysInMonth().map((d, i) => {
                      const att = getAttendanceForDate(d.date);
                      const workLog = workLogs.find(w => w.date === d.date.toLocaleDateString('en-CA'));

                      return (
                        <div
                          key={i}
                          className={`bg-white min-h-[100px] p-2 relative ${!d.isCurrentMonth ? 'bg-slate-50 text-slate-400' : ''}`}
                        >
                          <span className={`text-xs font-medium ${d.date.toDateString() === new Date().toDateString() ? 'bg-blue-600 text-white w-5 h-5 rounded-full flex items-center justify-center' : ''}`}>
                            {d.date.getDate()}
                          </span>

                          <div className="flex flex-col gap-1 mt-1">
                            {att && d.isCurrentMonth && (
                              <div className={`p-1 rounded text-[10px] font-medium truncate ${att.status === 'present' ? 'bg-green-100 text-green-700' :
                                att.status === 'absent' ? 'bg-red-100 text-red-700' :
                                  att.status === 'on_leave' ? 'bg-yellow-100 text-yellow-700 w-full whitespace-normal' : 'bg-slate-100'
                                }`}>
                                <div className="flex flex-col">
                                  <span className="capitalize font-bold">{att.status === 'on_leave' ? 'Leave' : att.status}</span>
                                  {att.clock_in && <span className="">{new Date(att.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {att.clock_out ? new Date(att.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}</span>}
                                </div>
                              </div>
                            )}

                            {workLog && d.isCurrentMonth && (
                              <div className="p-1 rounded text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-100 truncate" title={workLog.remarks}>
                                <div className="font-bold">Work Log</div>
                                <div>{workLog.service}</div>
                                <div>{workLog.data_collected} Data, {workLog.clients_contacted} Clients</div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="flex gap-4 text-xs text-slate-600 mt-2 justify-center">
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-100 rounded"></div> Present</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-100 rounded"></div> Absent</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-yellow-100 rounded"></div> Leave</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div >
  );
}
