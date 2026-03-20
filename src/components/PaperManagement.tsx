import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Plus, FileText, Users, Tag, DollarSign, CheckCircle, XCircle, Clock, Trash2 } from 'lucide-react';
import type { Database } from '../lib/database.types';
import { AddPaperModal } from './modals/AddPaperModal';
import { PaperDetailModal } from './modals/PaperDetailModal';
import { Skeleton } from './ui/Skeleton';
import { Breadcrumbs } from './Breadcrumbs';


type Paper = Database['public']['Tables']['papers']['Row'] & {
  status?: Database['public']['Tables']['statuses']['Row'];
  corresponding_author?: Database['public']['Tables']['authors']['Row'];
  paper_authors?: Array<{
    author: Database['public']['Tables']['authors']['Row'];
    is_corresponding: boolean;
  }>;
  creator?: {
    name: string;
    role: string;
  };
};

type Status = Database['public']['Tables']['statuses']['Row'];
interface PaperManagementProps {
  initialPaperId?: string;
  onNavigate?: (view: string) => void;
}

export function PaperManagement({ initialPaperId, onNavigate }: PaperManagementProps) {
  const { employee } = useAuth();
  const [papers, setPapers] = useState<Paper[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'long_paper' | 'short_paper'>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'pending' | 'paid' | 'failed'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedPaper, setSelectedPaper] = useState<Paper | null>(null);

  useEffect(() => {
    if (initialPaperId && papers.length > 0) {
      const paper = papers.find(p => p.id === initialPaperId);
      if (paper) {
        setSelectedPaper(paper);
      }
    }
  }, [initialPaperId, papers]);



  useEffect(() => {
    if (employee) {
      loadData();
    }
  }, [employee, activeTab, paymentFilter]);

  const loadData = async () => {
    try {
      const statusesPromise = supabase
        .from('statuses')
        .select('*')
        .order('order_index', { ascending: true });

      let papersQuery = supabase
        .from('papers')
        .select(`
          *,
          status: status_id(*),
          corresponding_author: corresponding_author_id(*),
          paper_authors(
            is_corresponding,
            author: authors(*)
          ),
          creator: employees!papers_created_by_fkey(name, role)
        `);

      if (activeTab !== 'all') {
        papersQuery = papersQuery.eq('type', activeTab);
      }

      if (paymentFilter !== 'all') {
        papersQuery = papersQuery.eq('payment_status', paymentFilter);
      }

      const [statusesResult, papersResult] = await Promise.all([
        statusesPromise,
        papersQuery.order('created_at', { ascending: false }),
      ]);

      if (statusesResult.error) throw statusesResult.error;
      if (papersResult.error) throw papersResult.error;

      setStatuses(statusesResult.data || []);
      setPapers(papersResult.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updatePaperStatus = async (paperId: string, statusId: string) => {
    try {
      const { error } = await supabase
        .from('papers')
        .update({ status_id: statusId })
        .eq('id', paperId);

      if (error) throw error;
      await loadData();
    } catch (error) {
      console.error('Error updating paper status:', error);
    }
  };

  const deletePaper = async (e: React.MouseEvent, paperId: string) => {
    e.stopPropagation(); // Prevent opening the modal
    if (!window.confirm('Are you sure you want to delete this paper? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('papers')
        .delete()
        .eq('id', paperId);

      if (error) throw error;
      await loadData();
    } catch (error) {
      console.error('Error deleting paper:', error);
      alert('Failed to delete paper. Please try again.');
    }
  };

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

        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-32" />
          <div className="ml-auto flex gap-2">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-96 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', onClick: () => onNavigate?.('dashboard') }, { label: 'Papers' }]} />
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Paper Management</h2>
          <p className="text-slate-600 dark:text-slate-300 mt-1">Track and manage your research papers</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2.5 rounded-lg transition-all shadow-lg hover:shadow-xl"
        >
          <Plus className="w-5 h-5" />
          New Paper
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${activeTab === 'all'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
          >
            All Papers
          </button>
          <button
            onClick={() => setActiveTab('long_paper')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${activeTab === 'long_paper'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
          >
            Long Papers
          </button>
          <button
            onClick={() => setActiveTab('short_paper')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${activeTab === 'short_paper'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
          >
            Short Papers
          </button>
        </div>
        <div className="flex gap-2 ml-auto">
          <button
            onClick={() => setPaymentFilter('all')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${paymentFilter === 'all'
              ? 'bg-slate-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
          >
            All Payments
          </button>
          <button
            onClick={() => setPaymentFilter('pending')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${paymentFilter === 'pending'
              ? 'bg-yellow-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
          >
            Pending
          </button>
          <button
            onClick={() => setPaymentFilter('paid')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${paymentFilter === 'paid'
              ? 'bg-green-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
          >
            Paid
          </button>
          <button
            onClick={() => setPaymentFilter('failed')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${paymentFilter === 'failed'
              ? 'bg-red-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
          >
            Failed
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {papers.map((paper) => (
          <div
            key={paper.id}
            onClick={() => setSelectedPaper(paper)}
            className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 hover:shadow-md transition-all cursor-pointer"
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
                <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white truncate">{paper.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 capitalize">{paper.type.replace('_', ' ')}</p>
                {paper.creator && paper.created_by !== employee?.id && (
                  <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                    Created by {paper.creator?.name || 'Unknown'}
                  </p>
                )}
              </div>
              {employee && (['admin', 'manager'].includes(employee.role?.toLowerCase() || '') || paper.created_by === employee.id) && (
                <button
                  onClick={(e) => deletePaper(e, paper.id)}
                  className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors flex items-center gap-1"
                  title="Delete Paper"
                >
                  <Trash2 className="w-5 h-5" />
                  <span className="text-xs font-bold">Delete</span>
                </button>
              )}
            </div>

            {paper.subject_area && (
              <div className="flex items-center gap-2 mb-3">
                <Tag className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <span className="text-sm text-slate-600 dark:text-slate-400">{paper.subject_area}</span>
              </div>
            )}

            {paper.description && (
              <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mb-4">{paper.description}</p>
            )}

            {paper.paper_authors && paper.paper_authors.length > 0 && (
              <div className="mb-4 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Authors ({paper.paper_authors.length})
                  </p>
                </div>
                <div className="space-y-1">
                  {paper.paper_authors.map((pa, index) => {
                    if (!pa.author) return null;
                    return (
                      <div key={pa.author.id || index} className="flex items-center gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-slate-900 dark:text-white truncate">
                            {pa.author.name}
                            {pa.is_corresponding && (
                              <span className="ml-1 text-xs text-blue-600 dark:text-blue-400 font-medium">
                                (Corresponding)
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{pa.author.affiliation}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Payment Status
                  </label>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full flex items-center gap-1 ${paper.payment_status === 'paid'
                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                    : paper.payment_status === 'failed'
                      ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                      : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                    }`}>
                    {paper.payment_status === 'paid' ? (
                      <><CheckCircle className="w-3 h-3" /> Paid</>
                    ) : paper.payment_status === 'failed' ? (
                      <><XCircle className="w-3 h-3" /> Failed</>
                    ) : (
                      <><Clock className="w-3 h-3" /> Pending</>
                    )}
                  </span>
                </div>
                {paper.payment_amount && (
                  <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <DollarSign className="w-4 h-4" />
                    <span>${paper.payment_amount}</span>
                    {paper.payment_date && (
                      <span className="text-xs">• {new Date(paper.payment_date).toLocaleDateString()}</span>
                    )}
                  </div>
                )}
              </div>

              <div onClick={(e) => e.stopPropagation()}>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Status
                </label>
                <select
                  value={paper.status_id || ''}
                  onChange={(e) => updatePaperStatus(paper.id, e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">No Status</option>
                  {statuses.map((status) => (
                    <option key={status.id} value={status.id}>
                      {status.name}
                    </option>
                  ))}
                </select>
                {paper.status && (
                  <div className="mt-2 flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: paper.status.color }}
                    />
                    <span className="text-sm text-slate-600 dark:text-slate-400">{paper.status.name}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 text-xs text-slate-500 dark:text-slate-500">
              Created {new Date(paper.created_at).toLocaleDateString()}
            </div>
          </div>
        ))}
      </div>

      {papers.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
          <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <p className="text-slate-600 dark:text-slate-400">No papers found</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-4 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
          >
            Create your first paper
          </button>
        </div>
      )}

      <AddPaperModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={loadData}
      />

      <PaperDetailModal
        paper={selectedPaper}
        isOpen={!!selectedPaper}
        onClose={() => setSelectedPaper(null)}
      />
    </div>
  );
}
