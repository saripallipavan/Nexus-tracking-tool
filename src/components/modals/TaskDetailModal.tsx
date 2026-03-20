import { X, Calendar, Clock, FileText, User, Tag, AlertCircle } from 'lucide-react';
import type { Database } from '../../lib/database.types';

type Task = Database['public']['Tables']['tasks']['Row'] & {
    assignee?: Database['public']['Tables']['employees']['Row'];
    assigner?: Database['public']['Tables']['employees']['Row'];
};

interface TaskDetailModalProps {
    task: Task | null;
    isOpen: boolean;
    onClose: () => void;
}

export function TaskDetailModal({ task, isOpen, onClose }: TaskDetailModalProps) {
    if (!isOpen || !task) return null;

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case 'high': return 'text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400';
            case 'medium': return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 dark:text-yellow-400';
            case 'low': return 'text-green-600 bg-green-50 dark:bg-green-900/20 dark:text-green-400';
            default: return 'text-slate-600 bg-slate-50 dark:bg-slate-800 dark:text-slate-400';
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'done': return 'text-green-600 bg-green-50 dark:bg-green-900/20 dark:text-green-400';
            case 'in_progress': return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400';
            case 'under_review': return 'text-purple-600 bg-purple-50 dark:bg-purple-900/20 dark:text-purple-400';
            default: return 'text-slate-600 bg-slate-50 dark:bg-slate-800 dark:text-slate-400';
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="flex items-start justify-between p-6 border-b border-slate-200 dark:border-slate-700">
                    <div>
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{task.title}</h3>
                        <div className="flex items-center gap-2 mt-2">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusColor(task.status)}`}>
                                {task.status.replace('_', ' ')}
                            </span>
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getPriorityColor(task.priority)}`}>
                                {task.priority} Priority
                            </span>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-1"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <div>
                                <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Details</h4>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                        <Tag className="w-4 h-4 text-slate-400" />
                                        <span className="capitalize">{task.type.replace('_', ' ')}</span>
                                    </div>
                                    {task.deadline && (
                                        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                            <Calendar className="w-4 h-4 text-slate-400" />
                                            <span>Due {new Date(task.deadline).toLocaleDateString()}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div>
                                <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">People</h4>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                        <User className="w-4 h-4 text-slate-400" />
                                        <span>Assigned to: {task.assignee?.name || 'Unassigned'}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                        <User className="w-4 h-4 text-slate-400" />
                                        <span>Assigned by: {task.assigner?.name || 'Unknown'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-slate-50 dark:bg-slate-700/30 rounded-lg p-4">
                            <h4 className="text-sm font-medium text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                                <AlertCircle className="w-4 h-4" />
                                Description
                            </h4>
                            <p className="text-slate-600 dark:text-slate-300 text-sm whitespace-pre-wrap">
                                {task.description || 'No description provided.'}
                            </p>
                        </div>
                    </div>

                    {task.file_url && (
                        <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">Attachments</h4>
                            <a
                                href={task.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-sm font-medium"
                            >
                                <FileText className="w-4 h-4" />
                                View Attached File
                            </a>
                        </div>
                    )}

                    <div className="border-t border-slate-200 dark:border-slate-700 pt-4 flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Created {new Date(task.created_at).toLocaleDateString()}
                        </div>
                        <div>
                            ID: {task.id.slice(0, 8)}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
