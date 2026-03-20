import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useToast } from '../contexts/ToastContext';
import { getDataScope } from '../lib/rbac';
import {
  Star,
  Award,
  Plus,
  Edit,
  Eye,
  CheckCircle,
  Clock,
  FileText,
} from 'lucide-react';

interface PerformanceReview {
  id: string;
  employee_id: string;
  reviewer_id: string;
  review_period_start: string;
  review_period_end: string;
  overall_rating: number;
  technical_skills_rating: number;
  communication_rating: number;
  teamwork_rating: number;
  achievements: string;
  areas_for_improvement: string;
  goals_next_period: string;
  comments: string;
  status: string;
  created_at: string;
  employee?: {
    name: string;
    role: string;
    department: string;
  };
  reviewer?: {
    name: string;
  };
}

export function PerformanceReviews() {
  const { employee } = useAuth();
  const { success, error: showError } = useToast();
  const [reviews, setReviews] = useState<PerformanceReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedReview, setSelectedReview] = useState<PerformanceReview | null>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    employee_id: '',
    review_period_start: '',
    review_period_end: '',
    overall_rating: 3,
    technical_skills_rating: 3,
    communication_rating: 3,
    teamwork_rating: 3,
    achievements: '',
    areas_for_improvement: '',
    goals_next_period: '',
    comments: '',
    status: 'draft',
  });

  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const filteredReviews = reviews.filter(review => {
    const matchesDepartment = !filterDepartment || review.employee?.department === filterDepartment;
    const matchesEmployee = !filterEmployee || review.employee_id === filterEmployee;
    const matchesStatus = !filterStatus || review.status === filterStatus;
    return matchesDepartment && matchesEmployee && matchesStatus;
  });

  const uniqueDepartments = Array.from(new Set(employees.map(e => e.department).filter(Boolean)));


  useEffect(() => {
    if (employee) {
      loadReviews();
      if (['Admin', 'HR', 'Manager'].includes(employee.role)) {
        loadEmployees();
      }
    }
  }, [employee]);

  const loadReviews = async () => {
    try {
      let query = supabase
        .from('performance_reviews')
        .select(`
  *,
  employee: employee_id(name, role, department),
    reviewer: reviewer_id(name)
        `)
        .order('created_at', { ascending: false });

      const dataScope = getDataScope(employee?.role as any);

      if (dataScope === 'own') {
        query = query.eq('employee_id', employee!.id);
      } else if (dataScope === 'team' && employee?.department) {
        const { data: teamMembers } = await supabase
          .from('employees')
          .select('id')
          .eq('department', employee.department);

        const memberIds = teamMembers?.map(m => m.id) || [];
        if (memberIds.length > 0) {
          query = query.in('employee_id', memberIds);
        }
      }

      const { data, error } = await query;
      if (error) throw error;

      let reviewList = data || [];
      if (['Admin', 'Manager'].includes(employee?.role || '')) {
        reviewList = reviewList.filter(r => r.employee_id !== employee!.id);
      }

      setReviews(reviewList);
    } catch (error) {
      console.error('Error loading reviews:', error);
      showError('Failed to load performance reviews');
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      let query = supabase.from('employees').select('id, name, role, department').eq('status', 'active');

      // Apply department filter for all reviewers if they have a specific department assigned
      if (['Manager', 'Admin', 'HR'].includes(employee?.role || '') && employee?.department) {
        query = query.eq('department', employee.department);
      }

      const { data, error } = await query;
      if (error) throw error;

      let empList = data || [];

      // Remove self from the list
      if (employee?.id) {
        empList = empList.filter(e => e.id !== employee.id);
      }

      // Role-based filtering of reviewees
      if (['Admin', 'Manager'].includes(employee?.role || '')) {
        // Admin & Manager can review: HR, Team Lead, Employee, Intern
        const allowedRoles = ['HR', 'Team Lead', 'Employee', 'Intern'];
        empList = empList.filter(e => allowedRoles.includes(e.role));
      } else if (employee?.role === 'HR') {
        // HR can ONLY review: Employee, Intern
        const allowedRoles = ['Employee', 'Intern'];
        empList = empList.filter(e => allowedRoles.includes(e.role));
      }

      setEmployees(empList);
    } catch (error) {
      console.error('Error loading employees:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.employee_id) {
      showError('Please select an employee');
      return;
    }

    try {
      const reviewData = {
        ...formData,
        // Send null if empty string to match DB schema if changed to nullable types, 
        // or let Supabase handle it if we updated the table.
        review_period_start: formData.review_period_start || null,
        review_period_end: formData.review_period_end || null,
        reviewer_id: employee!.id,
      };

      if (selectedReview) {
        const { error } = await supabase
          .from('performance_reviews')
          .update(reviewData)
          .eq('id', selectedReview.id);
        if (error) throw error;
        success('Review updated successfully');
      } else {
        const { error } = await supabase.from('performance_reviews').insert(reviewData);
        if (error) throw error;
        success('Review created successfully');
      }

      setShowModal(false);
      resetForm();
      await loadReviews();
    } catch (error: any) {
      showError(error.message || 'Failed to save review');
    }
  };

  const resetForm = () => {
    setFormData({
      employee_id: '',
      review_period_start: '',
      review_period_end: '',
      overall_rating: 3,
      technical_skills_rating: 3,
      communication_rating: 3,
      teamwork_rating: 3,
      achievements: '',
      areas_for_improvement: '',
      goals_next_period: '',
      comments: '',
      status: 'draft',
    });
    setSelectedReview(null);
  };

  const editReview = (review: PerformanceReview) => {
    setSelectedReview(review);
    setFormData({
      employee_id: review.employee_id,
      review_period_start: review.review_period_start,
      review_period_end: review.review_period_end,
      overall_rating: review.overall_rating,
      technical_skills_rating: review.technical_skills_rating,
      communication_rating: review.communication_rating,
      teamwork_rating: review.teamwork_rating,
      achievements: review.achievements || '',
      areas_for_improvement: review.areas_for_improvement || '',
      goals_next_period: review.goals_next_period || '',
      comments: review.comments || '',
      status: review.status,
    });
    setShowModal(true);
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4.5) return 'text-green-600 bg-green-50';
    if (rating >= 3.5) return 'text-blue-600 bg-blue-50';
    if (rating >= 2.5) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700';
      case 'submitted': return 'bg-blue-100 text-blue-700';
      case 'draft': return 'bg-slate-100 text-slate-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const calculateAverageRating = () => {
    if (filteredReviews.length === 0) return 0;
    const sum = filteredReviews.reduce((acc, r) => acc + r.overall_rating, 0);
    return (sum / filteredReviews.length).toFixed(1);
  };

  const canCreateReview = ['Admin', 'HR', 'Manager'].includes(employee?.role || '');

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
          <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-8 h-8 text-blue-600" />
            Performance Reviews
          </h2>
          <p className="text-slate-600 mt-1">Track and manage employee performance evaluations</p>
        </div>
        {canCreateReview && (
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            New Review
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <select
          value={filterDepartment}
          onChange={(e) => setFilterDepartment(e.target.value)}
          className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="">All Departments</option>
          {uniqueDepartments.map(dept => (
            <option key={dept} value={dept}>{dept}</option>
          ))}
        </select>

        <select
          value={filterEmployee}
          onChange={(e) => setFilterEmployee(e.target.value)}
          className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="">All Employees</option>
          {employees
            .filter(emp => !filterDepartment || emp.department === filterDepartment)
            .map(emp => (
              <option key={emp.id} value={emp.id}>{emp.name}</option>
            ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <span className="text-sm font-medium text-slate-600">Total Reviews</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">{filteredReviews.length}</p>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-2">
            <Star className="w-5 h-5 text-yellow-600" />
            <span className="text-sm font-medium text-slate-600">Average Rating</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">{calculateAverageRating()}</p>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <span className="text-sm font-medium text-slate-600">Completed</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {filteredReviews.filter(r => r.status === 'completed').length}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="w-5 h-5 text-slate-600" />
            <span className="text-sm font-medium text-slate-600">Pending</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {filteredReviews.filter(r => r.status !== 'completed').length}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Period</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Overall Rating</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Reviewer</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {reviews.map((review) => (
                <tr key={review.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-medium text-slate-900">{review.employee?.name}</p>
                      <p className="text-sm text-slate-500">{review.employee?.role}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {new Date(review.review_period_start).toLocaleDateString()} - {new Date(review.review_period_end).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className={`inline - flex items - center gap - 1 px - 3 py - 1 rounded - full ${getRatingColor(review.overall_rating)} `}>
                      <Star className="w-4 h-4 fill-current" />
                      <span className="font-semibold">{review.overall_rating.toFixed(1)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px - 3 py - 1 rounded - full text - xs font - medium ${getStatusColor(review.status)} `}>
                      {review.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{review.reviewer?.name}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {canCreateReview && review.status !== 'completed' && (
                        <button
                          onClick={() => editReview(review)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setSelectedReview(review);
                          setShowModal(true);
                        }}
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        title="View"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {reviews.length === 0 && (
            <div className="text-center py-12">
              <Award className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <p className="text-slate-600">No performance reviews yet</p>
              {canCreateReview && (
                <button
                  onClick={() => setShowModal(true)}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Create First Review
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4">
              <h3 className="text-xl font-bold text-slate-900">
                {selectedReview ? 'Edit Performance Review' : 'New Performance Review'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Employee *
                  </label>
                  <select
                    value={formData.employee_id}
                    onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    disabled={!!selectedReview}
                  >
                    <option value="">Select employee...</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="draft">Draft</option>
                    <option value="submitted">Submitted</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Period Start
                  </label>
                  <input
                    type="date"
                    value={formData.review_period_start}
                    onChange={(e) => setFormData({ ...formData, review_period_start: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Period End
                  </label>
                  <input
                    type="date"
                    value={formData.review_period_end}
                    onChange={(e) => setFormData({ ...formData, review_period_end: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-semibold text-slate-900">Ratings (1-5)</h4>

                {[
                  { key: 'overall_rating', label: 'Overall Performance' },
                  { key: 'technical_skills_rating', label: 'Technical Skills' },
                  { key: 'communication_rating', label: 'Communication' },
                  { key: 'teamwork_rating', label: 'Teamwork & Collaboration' },
                ].map(({ key, label }) => (
                  <div key={key}>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      {label}: {formData[key as keyof typeof formData]}
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.5"
                      value={formData[key as keyof typeof formData] as number}
                      onChange={(e) => setFormData({ ...formData, [key]: parseFloat(e.target.value) })}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-slate-500 mt-1">
                      <span>Poor (1)</span>
                      <span>Excellent (5)</span>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Key Achievements
                </label>
                <textarea
                  value={formData.achievements}
                  onChange={(e) => setFormData({ ...formData, achievements: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={3}
                  placeholder="List major accomplishments..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Areas for Improvement
                </label>
                <textarea
                  value={formData.areas_for_improvement}
                  onChange={(e) => setFormData({ ...formData, areas_for_improvement: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={3}
                  placeholder="Identify growth opportunities..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Goals for Next Period
                </label>
                <textarea
                  value={formData.goals_next_period}
                  onChange={(e) => setFormData({ ...formData, goals_next_period: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={3}
                  placeholder="Set objectives for the next review period..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Additional Comments
                </label>
                <textarea
                  value={formData.comments}
                  onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={3}
                  placeholder="Any other feedback..."
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {selectedReview ? 'Update Review' : 'Create Review'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
