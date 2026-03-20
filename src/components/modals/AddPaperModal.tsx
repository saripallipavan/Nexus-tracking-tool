import { useState, useEffect } from 'react';
import { X, Search, UserPlus, Trash2, Check } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import type { Database } from '../../lib/database.types';

type Author = Database['public']['Tables']['authors']['Row'];
type Status = Database['public']['Tables']['statuses']['Row'];

interface AddPaperModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddPaperModal({ isOpen, onClose, onSuccess }: AddPaperModalProps) {
  const { employee } = useAuth();
  const { success, error: showError } = useToast();
  const [loading, setLoading] = useState(false);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [selectedAuthors, setSelectedAuthors] = useState<Array<{ author: Author; isCorresponding: boolean }>>([]);
  const [authorSearchTerm, setAuthorSearchTerm] = useState('');
  const [showAuthorSearch, setShowAuthorSearch] = useState(false);
  const [showAddAuthorModal, setShowAddAuthorModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    type: 'long_paper' as 'long_paper' | 'short_paper',
    subject_area: '',
    description: '',
    status_id: '',
    corresponding_author_id: '',
    file_url: '',
    payment_status: 'pending' as 'pending' | 'paid' | 'failed',
    payment_amount: '',
    payment_date: '',
    payment_method: '',
    payment_notes: ''
  });

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    try {
      const [authorsResult, statusesResult] = await Promise.all([
        supabase.from('authors').select('*').not('approved_by', 'is', null).order('name'),
        supabase.from('statuses').select('*').order('order_index')
      ]);

      if (authorsResult.error) throw authorsResult.error;
      if (statusesResult.error) throw statusesResult.error;

      setAuthors(authorsResult.data || []);
      setStatuses(statusesResult.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const filteredAuthors = authors.filter(
    (author) =>
      (author.name.toLowerCase().includes(authorSearchTerm.toLowerCase()) ||
        author.email.toLowerCase().includes(authorSearchTerm.toLowerCase()) ||
        (author.affiliation?.toLowerCase().includes(authorSearchTerm.toLowerCase()) || false)) &&
      !selectedAuthors.some((sa) => sa.author.id === author.id)
  );

  const addAuthor = (author: Author) => {
    setSelectedAuthors([...selectedAuthors, { author, isCorresponding: selectedAuthors.length === 0 }]);
    setAuthorSearchTerm('');
    setShowAuthorSearch(false);
  };

  const removeAuthor = (authorId: string) => {
    const newSelectedAuthors = selectedAuthors.filter((sa) => sa.author.id !== authorId);
    if (newSelectedAuthors.length > 0 && !newSelectedAuthors.some((sa) => sa.isCorresponding)) {
      newSelectedAuthors[0].isCorresponding = true;
    }
    setSelectedAuthors(newSelectedAuthors);
  };

  const setCorrespondingAuthor = (authorId: string) => {
    setSelectedAuthors(
      selectedAuthors.map((sa) => ({
        ...sa,
        isCorresponding: sa.author.id === authorId,
      }))
    );
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const correspondingAuthor = selectedAuthors.find((sa) => sa.isCorresponding);

      const { data: paper, error: paperError } = await supabase.from('papers').insert([
        {
          title: formData.title,
          type: formData.type,
          subject_area: formData.subject_area || null,
          description: formData.description || null,
          status_id: formData.status_id || null,
          corresponding_author_id: correspondingAuthor?.author.id || null,
          file_url: formData.file_url || null,
          payment_status: formData.payment_status,
          payment_amount: formData.payment_amount ? parseFloat(formData.payment_amount) : null,
          payment_date: formData.payment_date || null,
          payment_method: formData.payment_method || null,
          payment_notes: formData.payment_notes || null,
          created_by: employee!.id,
        }
      ]).select().single();

      if (paperError) throw paperError;

      if (selectedAuthors.length > 0) {
        const paperAuthors = selectedAuthors.map((sa) => ({
          paper_id: paper.id,
          author_id: sa.author.id,
          is_corresponding: sa.isCorresponding,
        }));

        const { error: authorError } = await supabase.from('paper_authors').insert(paperAuthors);

        if (authorError) throw authorError;
      }

      success('Paper created successfully with authors');
      onSuccess();
      onClose();
      setFormData({
        title: '',
        type: 'long_paper',
        subject_area: '',
        description: '',
        status_id: '',
        corresponding_author_id: '',
        file_url: '',
        payment_status: 'pending',
        payment_amount: '',
        payment_date: '',
        payment_method: '',
        payment_notes: ''
      });
      setSelectedAuthors([]);
    } catch (error: any) {
      showError(error.message || 'Failed to create paper');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between p-6 border-b border-slate-200">
            <h3 className="text-2xl font-bold text-slate-900">Create New Paper</h3>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Research paper title"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Type <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="long_paper">Long Paper</option>
                  <option value="short_paper">Short Paper</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Subject Area
                </label>
                <input
                  type="text"
                  value={formData.subject_area}
                  onChange={(e) => setFormData({ ...formData, subject_area: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Artificial Intelligence"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Status
              </label>
              <select
                value={formData.status_id}
                onChange={(e) => setFormData({ ...formData, status_id: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">No Status</option>
                {statuses.map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-700">
                  Authors {formData.type === 'short_paper' && <span className="text-red-500">*</span>}
                </label>
                <button
                  type="button"
                  onClick={() => setShowAddAuthorModal(true)}
                  className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
                >
                  <UserPlus className="w-4 h-4" />
                  New Author
                </button>
              </div>

              {selectedAuthors.length > 0 && (
                <div className="space-y-2 mb-3">
                  {selectedAuthors.map(({ author, isCorresponding }) => (
                    <div
                      key={author.id}
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200"
                    >
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-900">{author.name}</p>
                        <p className="text-xs text-slate-600">{author.affiliation}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCorrespondingAuthor(author.id)}
                          className={`px-2 py-1 text-xs rounded ${isCorresponding
                            ? 'bg-blue-600 text-white'
                            : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-50'
                            }`}
                        >
                          {isCorresponding ? (
                            <span className="flex items-center gap-1">
                              <Check className="w-3 h-3" /> Corresponding
                            </span>
                          ) : (
                            'Set as Corresponding'
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeAuthor(author.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="text"
                    value={authorSearchTerm}
                    onChange={(e) => {
                      setAuthorSearchTerm(e.target.value);
                      setShowAuthorSearch(true);
                    }}
                    onFocus={() => setShowAuthorSearch(true)}
                    className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Search authors by name, email, or affiliation..."
                  />
                </div>

                {showAuthorSearch && authorSearchTerm && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {filteredAuthors.length === 0 ? (
                      <div className="p-4 text-center text-slate-600">
                        <p className="text-sm">No authors found</p>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddAuthorModal(true);
                            setShowAuthorSearch(false);
                          }}
                          className="mt-2 text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                          Add new author
                        </button>
                      </div>
                    ) : (
                      filteredAuthors.map((author) => (
                        <button
                          key={author.id}
                          type="button"
                          onClick={() => addAuthor(author)}
                          className="w-full text-left p-3 hover:bg-slate-50 border-b border-slate-100 last:border-b-0"
                        >
                          <p className="text-sm font-medium text-slate-900">{author.name}</p>
                          <p className="text-xs text-slate-600">{author.email}</p>
                          <p className="text-xs text-slate-500">{author.affiliation}</p>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Paper abstract or description"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                File URL
              </label>
              <input
                type="url"
                value={formData.file_url}
                onChange={(e) => setFormData({ ...formData, file_url: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="https://..."
              />
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-4">
              <h4 className="font-semibold text-slate-900">Payment Information</h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Payment Status
                  </label>
                  <select
                    value={formData.payment_status}
                    onChange={(e) => setFormData({ ...formData, payment_status: e.target.value as any })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.payment_amount}
                    onChange={(e) => setFormData({ ...formData, payment_amount: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={formData.payment_date}
                    onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Payment Method
                  </label>
                  <input
                    type="text"
                    value={formData.payment_method}
                    onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Credit Card, Bank Transfer, etc."
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Payment Notes
                </label>
                <textarea
                  value={formData.payment_notes}
                  onChange={(e) => setFormData({ ...formData, payment_notes: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Additional payment details or notes..."
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || (formData.type === 'short_paper' && selectedAuthors.length === 0)}
                className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating...' : 'Create Paper'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {showAddAuthorModal && (
        <QuickAddAuthorModal
          onClose={() => setShowAddAuthorModal(false)}
          onSuccess={(newAuthor) => {
            setAuthors([...authors, newAuthor]);
            addAuthor(newAuthor);
            setShowAddAuthorModal(false);
          }}
        />
      )}
    </>
  );
}

interface QuickAddAuthorModalProps {
  onClose: () => void;
  onSuccess: (author: Author) => void;
}

function QuickAddAuthorModal({ onClose, onSuccess }: QuickAddAuthorModalProps) {
  const { employee } = useAuth();
  const { success, error: showError } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    affiliation: '',
    country: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const authorId = crypto.randomUUID();

      // 1. Insert into clients (Dual Write)
      const { error: clientError } = await supabase
        .from('clients')
        .insert([
          {
            id: authorId,
            name: formData.name,
            email: formData.email,
            status: 'prospect',
            created_by: employee?.id,
          }
        ]);

      if (clientError) throw clientError;

      // 2. Insert into authors
      const { data, error } = await supabase
        .from('authors')
        .insert([
          {
            id: authorId,
            ...formData,
            created_by: employee!.id,
            approved_by: employee!.id,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      success('Author added successfully');
      onSuccess(data);
    } catch (error: any) {
      showError(error.message || 'Failed to add author');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <h3 className="text-xl font-bold text-slate-900">Add New Author</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Dr. John Doe"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="john.doe@university.edu"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Affiliation <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.affiliation}
              onChange={(e) => setFormData({ ...formData, affiliation: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="University Name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Country <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.country}
              onChange={(e) => setFormData({ ...formData, country: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="United States"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add Author'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
