import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useToast } from '../contexts/ToastContext';
import {
  GitBranch,
  Plus,
  X,
  CheckCircle,
  Circle,
  ChevronDown,
  ChevronRight,
  Trash2,

} from 'lucide-react';

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
}

interface Dependency {
  id: string;
  task_id: string;
  depends_on_task_id: string;
  depends_on_task?: Task;
}

interface Subtask {
  id: string;
  parent_task_id: string;
  title: string;
  description: string | null;
  status: string;
  order_index: number;
  assigned_to: string | null;
  assignee?: {
    name: string;
  };
}

interface TaskDependenciesProps {
  taskId: string;
  onUpdate?: () => void;
}

export function TaskDependencies({ taskId, onUpdate }: TaskDependenciesProps) {
  const { employee } = useAuth();
  const { success, error: showError } = useToast();
  const [dependencies, setDependencies] = useState<Dependency[]>([]);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [availableTasks, setAvailableTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDependency, setShowAddDependency] = useState(false);
  const [showAddSubtask, setShowAddSubtask] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [newSubtask, setNewSubtask] = useState({
    title: '',
    description: '',
  });
  const [expandedSubtasks, setExpandedSubtasks] = useState(true);
  const [expandedDependencies, setExpandedDependencies] = useState(true);

  useEffect(() => {
    loadData();
  }, [taskId]);

  const loadData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadDependencies(),
        loadSubtasks(),
        loadAvailableTasks(),
      ]);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDependencies = async () => {
    const { data, error } = await supabase
      .from('task_dependencies')
      .select(`
        id,
        task_id,
        depends_on_task_id,
        depends_on_task:depends_on_task_id (
          id,
          title,
          status,
          priority
        )
      `)
      .eq('task_id', taskId);

    if (error) throw error;
    const formattedData = (data || []).map((item: any) => ({
      ...item,
      depends_on_task: Array.isArray(item.depends_on_task) ? item.depends_on_task[0] : item.depends_on_task
    }));
    setDependencies(formattedData);
  };

  const loadSubtasks = async () => {
    const { data, error } = await supabase
      .from('subtasks')
      .select(`
        id,
        parent_task_id,
        title,
        description,
        status,
        order_index,
        assigned_to,
        assignee:assigned_to (
          name
        )
      `)
      .eq('parent_task_id', taskId)
      .order('order_index');

    if (error) throw error;
    const formattedData = (data || []).map((item: any) => ({
      ...item,
      assignee: Array.isArray(item.assignee) ? item.assignee[0] : item.assignee
    }));
    setSubtasks(formattedData);
  };

  const loadAvailableTasks = async () => {
    const { data, error } = await supabase
      .from('tasks')
      .select('id, title, status, priority')
      .neq('id', taskId)
      .neq('status', 'done');

    if (error) throw error;
    setAvailableTasks(data || []);
  };

  const addDependency = async () => {
    if (!selectedTaskId) return;

    try {
      const { error } = await supabase.from('task_dependencies').insert({
        task_id: taskId,
        depends_on_task_id: selectedTaskId,
      });

      if (error) throw error;

      success('Dependency added successfully');
      setShowAddDependency(false);
      setSelectedTaskId('');
      await loadDependencies();
      onUpdate?.();
    } catch (error: any) {
      showError(error.message || 'Failed to add dependency');
    }
  };

  const removeDependency = async (dependencyId: string) => {
    try {
      const { error } = await supabase
        .from('task_dependencies')
        .delete()
        .eq('id', dependencyId);

      if (error) throw error;

      success('Dependency removed successfully');
      await loadDependencies();
      onUpdate?.();
    } catch (error: any) {
      showError(error.message || 'Failed to remove dependency');
    }
  };

  const addSubtask = async () => {
    if (!newSubtask.title.trim()) return;

    try {
      const { error } = await supabase.from('subtasks').insert({
        parent_task_id: taskId,
        title: newSubtask.title.trim(),
        description: newSubtask.description.trim() || null,
        status: 'not_started',
        order_index: subtasks.length,
        assigned_to: employee!.id,
      });

      if (error) throw error;

      success('Subtask added successfully');
      setShowAddSubtask(false);
      setNewSubtask({ title: '', description: '' });
      await loadSubtasks();
      onUpdate?.();
    } catch (error: any) {
      showError(error.message || 'Failed to add subtask');
    }
  };

  const toggleSubtaskStatus = async (subtask: Subtask) => {
    const newStatus = subtask.status === 'done' ? 'not_started' : 'done';

    try {
      const { error } = await supabase
        .from('subtasks')
        .update({ status: newStatus })
        .eq('id', subtask.id);

      if (error) throw error;

      await loadSubtasks();
      onUpdate?.();
    } catch (error: any) {
      showError(error.message || 'Failed to update subtask');
    }
  };

  const deleteSubtask = async (subtaskId: string) => {
    try {
      const { error } = await supabase.from('subtasks').delete().eq('id', subtaskId);

      if (error) throw error;

      success('Subtask deleted successfully');
      await loadSubtasks();
      onUpdate?.();
    } catch (error: any) {
      showError(error.message || 'Failed to delete subtask');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'done':
        return 'text-green-600 bg-green-50';
      case 'in_progress':
        return 'text-blue-600 bg-blue-50';
      case 'under_review':
        return 'text-purple-600 bg-purple-50';
      default:
        return 'text-slate-600 bg-slate-50';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-600';
      case 'medium':
        return 'text-yellow-600';
      case 'low':
        return 'text-green-600';
      default:
        return 'text-slate-600';
    }
  };

  const completedSubtasks = subtasks.filter(st => st.status === 'done').length;
  const completionPercentage = subtasks.length > 0
    ? Math.round((completedSubtasks / subtasks.length) * 100)
    : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setExpandedSubtasks(!expandedSubtasks)}
            className="flex items-center gap-2 text-lg font-semibold text-slate-900 hover:text-blue-600 transition-colors"
          >
            {expandedSubtasks ? (
              <ChevronDown className="w-5 h-5" />
            ) : (
              <ChevronRight className="w-5 h-5" />
            )}
            Subtasks ({completedSubtasks}/{subtasks.length})
          </button>
          <button
            onClick={() => setShowAddSubtask(true)}
            className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            Add Subtask
          </button>
        </div>

        {expandedSubtasks && (
          <>
            {subtasks.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex-1 bg-slate-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${completionPercentage}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium text-slate-700">{completionPercentage}%</span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {subtasks.map((subtask) => (
                <div
                  key={subtask.id}
                  className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <button
                    onClick={() => toggleSubtaskStatus(subtask)}
                    className="flex-shrink-0 mt-0.5"
                  >
                    {subtask.status === 'done' ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-medium ${subtask.status === 'done' ? 'line-through text-slate-500' : 'text-slate-900'
                        }`}
                    >
                      {subtask.title}
                    </p>
                    {subtask.description && (
                      <p className="text-sm text-slate-600 mt-1">{subtask.description}</p>
                    )}
                    {subtask.assignee && (
                      <p className="text-xs text-slate-500 mt-1">Assigned to {subtask.assignee.name}</p>
                    )}
                  </div>
                  <button
                    onClick={() => deleteSubtask(subtask.id)}
                    className="flex-shrink-0 p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {subtasks.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  <Circle className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                  <p>No subtasks yet</p>
                </div>
              )}
            </div>
          </>
        )}

        {showAddSubtask && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-medium text-slate-900 mb-3">Add New Subtask</h4>
            <input
              type="text"
              value={newSubtask.title}
              onChange={(e) => setNewSubtask({ ...newSubtask, title: e.target.value })}
              placeholder="Subtask title"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg mb-2"
            />
            <textarea
              value={newSubtask.description}
              onChange={(e) => setNewSubtask({ ...newSubtask, description: e.target.value })}
              placeholder="Description (optional)"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg mb-3 resize-none"
              rows={2}
            />
            <div className="flex gap-2">
              <button
                onClick={addSubtask}
                disabled={!newSubtask.title.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setShowAddSubtask(false);
                  setNewSubtask({ title: '', description: '' });
                }}
                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setExpandedDependencies(!expandedDependencies)}
            className="flex items-center gap-2 text-lg font-semibold text-slate-900 hover:text-blue-600 transition-colors"
          >
            {expandedDependencies ? (
              <ChevronDown className="w-5 h-5" />
            ) : (
              <ChevronRight className="w-5 h-5" />
            )}
            <GitBranch className="w-5 h-5" />
            Dependencies ({dependencies.length})
          </button>
          <button
            onClick={() => setShowAddDependency(true)}
            className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            Add Dependency
          </button>
        </div>

        {expandedDependencies && (
          <>
            <div className="space-y-2">
              {dependencies.map((dep) => (
                <div
                  key={dep.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">{dep.depends_on_task?.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(dep.depends_on_task?.status || '')}`}>
                        {dep.depends_on_task?.status?.replace('_', ' ')}
                      </span>
                      <span className={`text-xs font-medium ${getPriorityColor(dep.depends_on_task?.priority || '')}`}>
                        {dep.depends_on_task?.priority} priority
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => removeDependency(dep.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {dependencies.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  <GitBranch className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                  <p>No dependencies yet</p>
                </div>
              )}
            </div>
          </>
        )}

        {showAddDependency && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-medium text-slate-900 mb-3">Add Dependency</h4>
            <p className="text-sm text-slate-600 mb-3">
              This task depends on the completion of:
            </p>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg mb-3"
            >
              <option value="">Select a task...</option>
              {availableTasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title} ({task.status})
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                onClick={addDependency}
                disabled={!selectedTaskId}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setShowAddDependency(false);
                  setSelectedTaskId('');
                }}
                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
