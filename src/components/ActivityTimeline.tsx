import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { formatDate } from '../lib/formatDate';
import {
  FileText,
  Users,
  ClipboardList,
  Calendar,
  UserPlus,
  Edit,
  Trash2,
  Plus,
  MessageSquare,
} from 'lucide-react';

interface ActivityLogEntry {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  changes: any;
  created_at: string;
  employee?: {
    id: string;
    name: string;
    role: string;
  };
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
  employee?: {
    id: string;
    name: string;
    role: string;
  };
}

interface ActivityTimelineProps {
  entityType?: string;
  entityId?: string;
  showComments?: boolean;
}

export function ActivityTimeline({ entityType, entityId, showComments = true }: ActivityTimelineProps) {
  const { employee } = useAuth();
  const [activities, setActivities] = useState<ActivityLogEntry[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [activeTab, setActiveTab] = useState<'activity' | 'comments'>('activity');

  useEffect(() => {
    loadActivities();
    if (showComments && entityType && entityId) {
      loadComments();
    }
  }, [entityType, entityId]);

  const loadActivities = async () => {
    try {
      let query = supabase
        .from('activity_log')
        .select(`
          id,
          action,
          entity_type,
          entity_id,
          changes,
          created_at,
          employee:employee_id (
            id,
            name,
            role
          )
        `)
        .order('created_at', { ascending: false })
        .limit(50);

      if (entityType && entityId) {
        query = query.eq('entity_type', entityType).eq('entity_id', entityId);
      }

      const { data, error } = await query;
      if (error) throw error;
      const formattedData = (data || []).map((item: any) => ({
        ...item,
        employee: Array.isArray(item.employee) ? item.employee[0] : item.employee
      }));
      setActivities(formattedData);
    } catch (error) {
      console.error('Error loading activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async () => {
    if (!entityType || !entityId) return;

    try {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          id,
          content,
          created_at,
          updated_at,
          employee:employee_id (
            id,
            name,
            role
          )
        `)
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      const formattedData = (data || []).map((item: any) => ({
        ...item,
        employee: Array.isArray(item.employee) ? item.employee[0] : item.employee
      }));
      setComments(formattedData);
    } catch (error) {
      console.error('Error loading comments:', error);
    }
  };

  const addComment = async () => {
    if (!newComment.trim() || !entityType || !entityId) return;

    try {
      const { error } = await supabase.from('comments').insert({
        entity_type: entityType,
        entity_id: entityId,
        content: newComment.trim(),
        employee_id: employee!.id,
      });

      if (error) throw error;

      setNewComment('');
      await loadComments();
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const deleteComment = async (commentId: string) => {
    try {
      const { error } = await supabase.from('comments').delete().eq('id', commentId);

      if (error) throw error;
      await loadComments();
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  };

  const getActivityIcon = (action: string, entityType: string) => {
    const actionLower = action.toLowerCase();

    if (actionLower.includes('create')) {
      if (entityType === 'task') return <ClipboardList className="w-4 h-4" />;
      if (entityType === 'paper') return <FileText className="w-4 h-4" />;
      if (entityType === 'author') return <Users className="w-4 h-4" />;
      if (entityType === 'employee') return <UserPlus className="w-4 h-4" />;
      return <Plus className="w-4 h-4" />;
    }

    if (actionLower.includes('update') || actionLower.includes('edit')) {
      return <Edit className="w-4 h-4" />;
    }

    if (actionLower.includes('delete')) {
      return <Trash2 className="w-4 h-4" />;
    }

    return <Calendar className="w-4 h-4" />;
  };

  const getActivityColor = (action: string) => {
    const actionLower = action.toLowerCase();
    if (actionLower.includes('create')) return 'bg-green-100 text-green-700 border-green-200';
    if (actionLower.includes('update') || actionLower.includes('edit')) return 'bg-blue-100 text-blue-700 border-blue-200';
    if (actionLower.includes('delete')) return 'bg-red-100 text-red-700 border-red-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const getActivityDescription = (activity: ActivityLogEntry) => {
    const name = activity.employee?.name || 'Someone';
    const action = activity.action.toLowerCase();
    const entity = activity.entity_type.replace('_', ' ');

    let description = `${name} ${action} ${entity}`;

    if (activity.changes) {
      const changes = activity.changes;
      const changeKeys = Object.keys(changes).filter(key => !key.startsWith('_'));
      if (changeKeys.length > 0) {
        const firstKey = changeKeys[0];
        description += ` (${firstKey})`;
      }
    }

    return description;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {showComments && entityType && entityId && (
        <div className="flex gap-2 border-b border-slate-200">
          <button
            onClick={() => setActiveTab('activity')}
            className={`px-4 py-2 font-medium transition-colors ${activeTab === 'activity'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Activity Log
          </button>
          <button
            onClick={() => setActiveTab('comments')}
            className={`px-4 py-2 font-medium transition-colors ${activeTab === 'comments'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Comments ({comments.length})
          </button>
        </div>
      )}

      {activeTab === 'activity' ? (
        <div className="space-y-3">
          {activities.length > 0 ? (
            activities.map((activity, index) => (
              <div key={activity.id} className="relative">
                {index < activities.length - 1 && (
                  <div className="absolute left-6 top-10 bottom-0 w-px bg-slate-200"></div>
                )}
                <div className="flex gap-4">
                  <div
                    className={`flex-shrink-0 w-12 h-12 rounded-full border-2 flex items-center justify-center ${getActivityColor(
                      activity.action
                    )}`}
                  >
                    {getActivityIcon(activity.action, activity.entity_type)}
                  </div>
                  <div className="flex-1 bg-white rounded-lg border border-slate-200 p-4 hover:border-blue-300 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">{getActivityDescription(activity)}</p>
                        {activity.employee && (
                          <p className="text-sm text-slate-600 mt-1">
                            by {activity.employee.name} ({activity.employee.role})
                          </p>
                        )}
                        {activity.changes && Object.keys(activity.changes).length > 0 && (
                          <div className="mt-2 p-2 bg-slate-50 rounded text-xs font-mono text-slate-700">
                            {Object.entries(activity.changes).map(([key, value]: [string, any]) => (
                              <div key={key} className="truncate">
                                <span className="font-semibold">{key}:</span> {JSON.stringify(value)}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <span className="text-xs text-slate-500 ml-4 whitespace-nowrap">
                        {formatDate(activity.created_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 text-slate-500">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p>No activity recorded yet</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows={3}
            />
            <div className="flex justify-end mt-2">
              <button
                onClick={addComment}
                disabled={!newComment.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                Post Comment
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {comments.length > 0 ? (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className="bg-white rounded-lg border border-slate-200 p-4 hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium text-slate-900">{comment.employee?.name}</p>
                      <p className="text-xs text-slate-500">{comment.employee?.role}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">{formatDate(comment.created_at)}</span>
                      {comment.employee?.id === employee?.id && (
                        <button
                          onClick={() => deleteComment(comment.id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-slate-700 whitespace-pre-wrap">{comment.content}</p>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-slate-500">
                <MessageSquare className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p>No comments yet. Be the first to comment!</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
