import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Plus, Users, Mail, Phone, Building, ExternalLink, CheckCircle, Clock } from 'lucide-react';
import type { Database } from '../lib/database.types';
import { AddAuthorModal } from './modals/AddAuthorModal';

type Author = Database['public']['Tables']['authors']['Row'];

export function AuthorManagement() {
  const { employee } = useAuth();
  const [authors, setAuthors] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterApproved, setFilterApproved] = useState<'all' | 'approved' | 'pending'>('all');
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    if (employee) {
      loadAuthors();
    }
  }, [employee, filterApproved]);

  const loadAuthors = async () => {
    try {
      let query = supabase.from('authors').select('*');

      if (filterApproved === 'approved') {
        query = query.not('approved_by', 'is', null);
      } else if (filterApproved === 'pending') {
        query = query.is('approved_by', null);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      setAuthors(data || []);
    } catch (error) {
      console.error('Error loading authors:', error);
    } finally {
      setLoading(false);
    }
  };

  const approveAuthor = async (authorId: string) => {
    try {
      const { error } = await supabase
        .from('authors')
        .update({ approved_by: employee!.id })
        .eq('id', authorId);

      if (error) throw error;
      await loadAuthors();
    } catch (error) {
      console.error('Error approving author:', error);
    }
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Author Management</h2>
          <p className="text-slate-600 mt-1">Manage research authors and contributors</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2.5 rounded-lg transition-all shadow-lg hover:shadow-xl"
        >
          <Plus className="w-5 h-5" />
          Add Author
        </button>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setFilterApproved('all')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            filterApproved === 'all'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          All Authors
        </button>
        <button
          onClick={() => setFilterApproved('approved')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            filterApproved === 'approved'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          Approved
        </button>
        <button
          onClick={() => setFilterApproved('pending')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            filterApproved === 'pending'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          Pending Approval
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {authors.map((author) => (
          <div
            key={author.id}
            className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 p-2 rounded-full">
                  <Users className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{author.name}</h3>
                  {author.approved_by ? (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                      <CheckCircle className="w-3 h-3" />
                      Approved
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-medium">
                      <Clock className="w-3 h-3" />
                      Pending
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Mail className="w-4 h-4 text-slate-400" />
                <a
                  href={`mailto:${author.email}`}
                  className="text-slate-600 hover:text-blue-600 transition-colors truncate"
                >
                  {author.email}
                </a>
              </div>

              {author.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-600">{author.phone}</span>
                </div>
              )}

              {author.affiliation && (
                <div className="flex items-center gap-2 text-sm">
                  <Building className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-600 truncate">{author.affiliation}</span>
                </div>
              )}

              {author.orcid && (
                <div className="flex items-center gap-2 text-sm">
                  <ExternalLink className="w-4 h-4 text-slate-400" />
                  <a
                    href={`https://orcid.org/${author.orcid}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700 transition-colors truncate"
                  >
                    {author.orcid}
                  </a>
                </div>
              )}

              {author.notes && (
                <div className="pt-3 border-t border-slate-200">
                  <p className="text-sm text-slate-600 line-clamp-2">{author.notes}</p>
                </div>
              )}
            </div>

            {!author.approved_by && ['Team Lead', 'Manager', 'HR', 'Admin'].includes(employee?.role || '') && (
              <button
                onClick={() => approveAuthor(author.id)}
                className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 rounded-lg transition-all"
              >
                Approve Author
              </button>
            )}
          </div>
        ))}
      </div>

      {authors.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">No authors found</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
          >
            Add your first author
          </button>
        </div>
      )}

      <AddAuthorModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={loadAuthors}
      />
    </div>
  );
}
