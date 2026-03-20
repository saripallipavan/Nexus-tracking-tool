import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Clock, User } from 'lucide-react';

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'not_started' | 'in_progress' | 'under_review' | 'done';
  priority: 'low' | 'medium' | 'high';
  assigned_to: string;
  assigned_by: string;
  deadline: string;
  assignee?: { name: string };
}

const columns = [
  { id: 'not_started', title: 'Not Started', color: 'bg-slate-100' },
  { id: 'in_progress', title: 'In Progress', color: 'bg-blue-100' },
  { id: 'under_review', title: 'Under Review', color: 'bg-yellow-100' },
  { id: 'done', title: 'Done', color: 'bg-green-100' },
];

const priorityColors = {
  low: 'bg-blue-100 text-blue-700',
  medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-red-100 text-red-700',
};

export function KanbanBoard() {
  const { employee } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);

  useEffect(() => {
    if (employee) {
      loadTasks();
    }
  }, [employee]);

  const loadTasks = async () => {
    if (!employee) return;

    try {
      let query = supabase
        .from('tasks')
        .select(`
          *,
          assignee:employees!tasks_assigned_to_fkey(name)
        `);

      if (employee.role === 'Employee') {
        query = query.eq('assigned_to', employee.id);
      } else if (employee.role === 'Team Lead') {
        query = query.or(`assigned_to.eq.${employee.id},assigned_by.eq.${employee.id}`);
      }

      const { data, error } = await query;

      if (error) throw error;
      setTasks((data as Task[]) || []);
    } catch (error) {
      console.error('Error loading tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragStart = (task: Task) => {
    setDraggedTask(task);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (status: Task['status']) => {
    if (!draggedTask) return;

    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status })
        .eq('id', draggedTask.id);

      if (error) throw error;

      setTasks((prev) =>
        prev.map((task) =>
          task.id === draggedTask.id ? { ...task, status } : task
        )
      );
    } catch (error) {
      console.error('Error updating task:', error);
    } finally {
      setDraggedTask(null);
    }
  };

  const getTasksByStatus = (status: string) => {
    return tasks.filter((task) => task.status === status);
  };

  const isOverdue = (deadline: string) => {
    return new Date(deadline) < new Date();
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading tasks...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Task Board</h2>
        <div className="flex gap-2">
          <span className="text-sm text-slate-600">Drag and drop to update status</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {columns.map((column) => (
          <div
            key={column.id}
            className="flex flex-col h-full"
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(column.id as Task['status'])}
          >
            <div className={`${column.color} rounded-t-lg p-4`}>
              <h3 className="font-semibold text-slate-900 flex items-center justify-between">
                {column.title}
                <span className="text-sm font-normal text-slate-600">
                  {getTasksByStatus(column.id).length}
                </span>
              </h3>
            </div>

            <div className="flex-1 bg-slate-50 rounded-b-lg p-4 space-y-3 min-h-[400px]">
              {getTasksByStatus(column.id).map((task) => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={() => handleDragStart(task)}
                  className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 hover:shadow-md transition-shadow cursor-move"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h4 className="font-medium text-slate-900 flex-1">{task.title}</h4>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${priorityColors[task.priority]
                        }`}
                    >
                      {task.priority}
                    </span>
                  </div>

                  {task.description && (
                    <p className="text-sm text-slate-600 mb-3 line-clamp-2">{task.description}</p>
                  )}

                  <div className="space-y-2">
                    {task.deadline && (
                      <div
                        className={`flex items-center gap-2 text-xs ${isOverdue(task.deadline) ? 'text-red-600' : 'text-slate-500'
                          }`}
                      >
                        <Clock className="h-3 w-3" />
                        <span>
                          {new Date(task.deadline).toLocaleDateString()}
                          {isOverdue(task.deadline) && ' (Overdue)'}
                        </span>
                      </div>
                    )}

                    {task.assignee && (
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <User className="h-3 w-3" />
                        <span>{task.assignee.name}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {getTasksByStatus(column.id).length === 0 && (
                <div className="flex items-center justify-center h-32 text-slate-400 text-sm">
                  No tasks
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
