import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Plus, Search, FileText, Clock, CheckCircle2, AlertCircle, CheckCheck, Trash2 } from 'lucide-react';
import type { Database } from '../lib/database.types';
import { AddTaskModal } from './modals/AddTaskModal';
import { TaskDetailModal } from './modals/TaskDetailModal';

import { ExportButton } from './ExportButton';
import { useDebounce } from '../hooks/useDebounce';
import { Skeleton } from './ui/Skeleton';
import { Breadcrumbs } from './Breadcrumbs';

type Task = Database['public']['Tables']['tasks']['Row'] & {
  assignee?: Database['public']['Tables']['employees']['Row'];
  assigner?: Database['public']['Tables']['employees']['Row'];
};

interface TaskManagementProps {
  initialTaskId?: string;
  onNavigate?: (view: string) => void;
}

export function TaskManagement({ initialTaskId, onNavigate }: TaskManagementProps) {
  const { employee } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  useEffect(() => {
    if (initialTaskId && tasks.length > 0) {
      const task = tasks.find(t => t.id === initialTaskId);
      if (task) {
        setSelectedTask(task);
      }
    }
  }, [initialTaskId, tasks]);


  useEffect(() => {
    if (employee) {
      loadTasks();
    }
  }, [employee, typeFilter, statusFilter, debouncedSearchQuery]);

  useEffect(() => {
    if (!employee) return;

    const channel = supabase
      .channel('tasks-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
        },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE' || payload.eventType === 'DELETE') {
            loadTasks();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employee]);

  const loadTasks = async () => {
    try {
      let query = supabase
        .from('tasks')
        .select('*, assignee:assigned_to(name, email), assigner:assigned_by(name, email), approver:approved_by(name, email)');

      // Team Leads see tasks they assigned
      if (employee?.role === 'Team Lead') {
        query = query.or(`assigned_to.eq.${employee.id},assigned_by.eq.${employee.id}`);
      }
      // Managers and Admins see all tasks
      else if (employee?.role === 'Manager' || employee?.role === 'Admin') {
        // No filter - see all tasks
      }
      // Regular employees see their assigned tasks
      else {
        query = query.eq('assigned_to', employee!.id);
      }

      if (typeFilter !== 'all') {
        query = query.eq('type', typeFilter);
      }

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      setTasks(data || []);
    } catch (error) {
      console.error('Error loading tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateTaskStatus = async (taskId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status: newStatus } as any)
        .eq('id', taskId);

      if (error) throw error;
      await loadTasks();
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const approveTask = async (taskId: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({
          approved_by: employee!.id,
          approved_at: new Date().toISOString()
        } as any)
        .eq('id', taskId);

      if (error) throw error;
      await loadTasks();
    } catch (error) {
      console.error('Error approving task:', error);
    }
  };

  const deleteTask = async (taskId: string) => {
    if (!window.confirm('Are you sure you want to delete this task? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId);

      if (error) throw error;
      await loadTasks();
    } catch (error) {
      console.error('Error deleting task:', error);
      alert('Failed to delete task');
    }
  };

  const canApproveTask = (task: Task) => {
    if (!employee) return false;
    // Team Leads can approve tasks they assigned
    if (employee.role === 'Team Lead' && task.assigned_by === employee.id) return true;
    // Managers and Admins can approve any task
    if (employee.role === 'Manager' || employee.role === 'Admin') return true;
    return false;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'not_started':
        return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'under_review':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
      case 'done':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low':
        return 'text-slate-600 dark:text-slate-400';
      case 'medium':
        return 'text-amber-600 dark:text-amber-400';
      case 'high':
        return 'text-red-600 dark:text-red-400';
      default:
        return 'text-slate-600 dark:text-slate-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'not_started':
        return <Clock className="w-4 h-4" />;
      case 'in_progress':
        return <Clock className="w-4 h-4" />;
      case 'under_review':
        return <AlertCircle className="w-4 h-4" />;
      case 'done':
        return <CheckCircle2 className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const filteredTasks = tasks.filter(task =>
    task.title.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
    task.description?.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="flex gap-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 flex-1" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', onClick: () => onNavigate?.('dashboard') }, { label: 'Tasks' }]} />
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Task Management</h2>
          <p className="text-slate-600 dark:text-slate-300 mt-1">Manage your papers and assignments</p>
        </div>
        <div className="flex items-center gap-3">
          <ExportButton
            data={filteredTasks.map(task => ({
              title: task.title,
              type: task.type,
              status: task.status,
              priority: task.priority,
              assignee: task.assignee?.name || 'N/A',
              deadline: task.deadline || 'No deadline'
            }))}
            filename="tasks-export"
            title="Task List"
          />
          {['Team Lead', 'Manager', 'Admin'].includes(employee?.role || '') && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2.5 rounded-lg transition-all shadow-lg hover:shadow-xl"
            >
              <Plus className="w-5 h-5" />
              Create Task
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex gap-2 overflow-x-auto">
          <button
            onClick={() => setTypeFilter('all')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${typeFilter === 'all'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
          >
            All Tasks
          </button>
          <button
            onClick={() => setTypeFilter('long_paper')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${typeFilter === 'long_paper'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
          >
            Long Papers
          </button>
          <button
            onClick={() => setTypeFilter('short_paper')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${typeFilter === 'short_paper'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
          >
            Short Papers
          </button>
        </div>

        <div className="flex-1 flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Status</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="under_review">Under Review</option>
            <option value="done">Done</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredTasks.map((task) => (
          <div
            key={task.id}
            className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 hover:shadow-md transition-all"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{task.title}</h3>
                </div>
                {task.description && (
                  <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{task.description}</p>
                )}
              </div>
              <span className={`text-xs font-bold uppercase ${getPriorityColor(task.priority)}`}>
                {task.priority}
              </span>
              {employee && (['admin', 'manager'].includes(employee.role?.toLowerCase() || '') || task.assigned_by === employee.id) && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteTask(task.id);
                  }}
                  className="ml-2 p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                  title="Delete Task"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">Type:</span>
                <span className="font-medium text-slate-900 dark:text-white capitalize">
                  {task.type.replace('_', ' ')}
                </span>
              </div>

              {task.deadline && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Deadline:</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {new Date(task.deadline).toLocaleDateString()}
                  </span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Status
                </label>
                <select
                  value={task.status}
                  onChange={(e) => updateTaskStatus(task.id, e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="not_started">Not Started</option>
                  <option value="in_progress">In Progress</option>
                  <option value="under_review">Under Review</option>
                  <option value="done">Done</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                {getStatusIcon(task.status)}
                <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                  {task.status.replace('_', ' ')}
                </span>
              </div>

              {task.approved_by && task.approved_at && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
                    <CheckCheck className="w-4 h-4" />
                    <span className="font-medium">Approved</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {new Date(task.approved_at).toLocaleDateString()}
                  </p>
                </div>
              )}

              {!task.approved_by && canApproveTask(task) && task.status === 'under_review' && (
                <button
                  onClick={() => approveTask(task.id)}
                  className="mt-3 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <CheckCheck className="w-4 h-4" />
                  Approve Task
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredTasks.length === 0 && (
        <div className="text-center py-12">
          <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <p className="text-slate-600 dark:text-slate-400">No tasks found</p>
        </div>
      )}

      <AddTaskModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={loadTasks}
      />

      <TaskDetailModal
        task={selectedTask}
        isOpen={!!selectedTask}
        onClose={() => setSelectedTask(null)}
      />
    </div>
  );
}
