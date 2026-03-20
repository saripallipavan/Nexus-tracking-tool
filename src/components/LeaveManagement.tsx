import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useToast } from '../contexts/ToastContext';
import { Calendar, Plus, Check, X, Search, Edit2, Save, Users } from 'lucide-react';
import { getDataScope } from '../lib/rbac';
import { ExportButton } from './ExportButton';

interface LeaveBalance {
  id: string;
  employee_id: string;
  year: number;
  casual_leave_total: number;
  casual_leave_used: number;
  sick_leave_total: number;
  sick_leave_used: number;
  annual_leave_total: number;
  annual_leave_used: number;
  employee?: {
    name: string;
    email: string;
    department: string;
  };
}

import type { Database } from '../lib/database.types';

type LeaveRequest = Database['public']['Tables']['leave_requests']['Row'] & {
  employee?: {
    name: string;
    role: string;
  };
  approver?: {
    name: string;
  };
};

interface LeaveManagementProps {
  viewMode?: 'personal' | 'management';
}

export function LeaveManagement({ viewMode = 'management' }: LeaveManagementProps) {
  const { employee } = useAuth();
  const { success: showSuccess, error: showError } = useToast();
  const [activeTab, setActiveTab] = useState<'my_leave' | 'manage_balances'>('my_leave');
  const [balance, setBalance] = useState<LeaveBalance | null>(null);
  const [allBalances, setAllBalances] = useState<LeaveBalance[]>([]);
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingBalance, setEditingBalance] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    casual_total: 0,
    sick_total: 0,
    annual_total: 0,
  });
  const [formData, setFormData] = useState({
    leave_type: 'casual',
    start_date: '',
    end_date: '',
    reason: '',
  });

  const isAdmin = ['Admin', 'HR'].includes(employee?.role || '');
  // If in personal mode, admin features (manage balances) should be hidden or inactive? 
  // Actually, "My Leave" navigation usually implies just "My Work". 
  // I will hide the "Manage Balances" tab if viewMode is personal.
  const showAdminTabs = isAdmin && viewMode === 'management';

  useEffect(() => {
    if (employee) {
      loadData();
    }
  }, [employee, activeTab, viewMode]);

  useEffect(() => {
    if (!employee) return;

    const channel = supabase
      .channel('leave-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'leave_requests',
        },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE' || payload.eventType === 'DELETE') {
            loadRequests();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employee, viewMode]);

  const loadData = async () => {
    setLoading(true);
    try {
      // If personal mode, we only care about personal data
      if (viewMode === 'personal' || activeTab === 'my_leave') {
        await Promise.all([loadBalance(), loadRequests()]);
      } else if (activeTab === 'manage_balances' && showAdminTabs) {
        await loadAllBalances();
      }
    } finally {
      setLoading(false);
    }
  };

  const loadBalance = async () => {
    try {
      const currentYear = new Date().getFullYear();
      const { data, error } = await supabase
        .from('leave_balance')
        .select('*')
        .eq('employee_id', employee!.id)
        .eq('year', currentYear)
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        // If totals are 0 (likely uninitialized), update with defaults
        if (data.casual_leave_total === 0 && data.sick_leave_total === 0 && data.annual_leave_total === 0) {
          const defaults = {
            casual_leave_total: 12,
            sick_leave_total: 10,
            annual_leave_total: 15
          };

          const { data: updated, error: updateError } = await supabase
            .from('leave_balance')
            .update(defaults)
            .eq('id', data.id)
            .select()
            .single();

          if (!updateError && updated) {
            setBalance(updated);
            return;
          }
        }
        setBalance(data);
      } else {
        const newBalance = {
          employee_id: employee!.id,
          year: currentYear,
          casual_leave_total: 12,
          casual_leave_used: 0,
          sick_leave_total: 10,
          sick_leave_used: 0,
          annual_leave_total: 15,
          annual_leave_used: 0,
        };

        const { data: created, error: createError } = await supabase
          .from('leave_balance')
          .insert(newBalance as any)
          .select()
          .single();

        if (createError) throw createError;
        setBalance(created);
      }
    } catch (error) {
      console.error('Error loading balance:', error);
      // Fallback to defaults in UI if DB fails, to avoid 0/0 confusion
      setBalance({
        id: 'temp',
        employee_id: employee!.id,
        year: new Date().getFullYear(),
        casual_leave_total: 12,
        casual_leave_used: 0,
        sick_leave_total: 10,
        sick_leave_used: 0,
        annual_leave_total: 15,
        annual_leave_used: 0
      });
    }
  };

  const loadAllBalances = async () => {
    try {
      const currentYear = new Date().getFullYear();

      // First get all employees
      const { data: employees, error: empError } = await supabase
        .from('employees')
        .select('id, name, email, department')
        .eq('status', 'active')
        .order('name');

      if (empError) throw empError;

      // Then get their balances
      const { data: balances, error: balError } = await supabase
        .from('leave_balance')
        .select('*')
        .eq('year', currentYear);

      if (balError) throw balError;

      // Merge and create missing balances
      const mergedBalances: LeaveBalance[] = [];

      for (const emp of employees || []) {
        const existingBalance = balances?.find(b => b.employee_id === emp.id);

        if (existingBalance) {
          mergedBalances.push({
            ...existingBalance,
            employee: emp
          });
        } else {
          // Create default balance for employee if missing
          const newBalance = {
            employee_id: emp.id,
            year: currentYear,
            casual_leave_total: 12,
            casual_leave_used: 0,
            sick_leave_total: 10,
            sick_leave_used: 0,
            annual_leave_total: 15,
            annual_leave_used: 0,
          };

          const { data: created } = await supabase
            .from('leave_balance')
            .insert(newBalance as any)
            .select()
            .single();

          if (created) {
            mergedBalances.push({
              ...created,
              employee: emp
            });
          }
        }
      }

      setAllBalances(mergedBalances);
    } catch (error) {
      console.error('Error loading all balances:', error);
      showError('Failed to load employee balances');
    }
  };

  const loadRequests = async () => {
    try {
      let query = supabase
        .from('leave_requests')
        .select(`
          *,
          employee:employees!employee_id(name, role, department),
          approver:employees!approved_by(name)
        `)
        .order('created_at', { ascending: false });

      let dataScope = getDataScope(employee?.role);

      // Force 'own' scope if in personal view mode
      if (viewMode === 'personal') {
        dataScope = 'own';
      }

      if (dataScope === 'own') {
        query = query.eq('employee_id', employee!.id);
      } else if (dataScope === 'team' && employee?.department) {
        const { data: teamMembers } = await supabase
          .from('employees')
          .select('id')
          .eq('department', employee.department);

        const teamIds = teamMembers?.map(m => m.id) || [];
        if (teamIds.length > 0) {
          query = query.in('employee_id', teamIds);
        }
      }

      const { data, error } = await query;
      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error('Error loading requests:', error);
    }
  };

  const handleUpdateBalance = async (balanceId: string) => {
    try {
      const { error } = await supabase
        .from('leave_balance')
        .update({
          casual_leave_total: editForm.casual_total,
          sick_leave_total: editForm.sick_total,
          annual_leave_total: editForm.annual_total,
        })
        .eq('id', balanceId);

      if (error) throw error;

      showSuccess('Leave balance updated successfully');
      setEditingBalance(null);
      await loadAllBalances();
    } catch (error: any) {
      showError(error.message || 'Failed to update balance');
    }
  };

  const startEditing = (bal: LeaveBalance) => {
    setEditingBalance(bal.id);
    setEditForm({
      casual_total: bal.casual_leave_total,
      sick_total: bal.sick_leave_total,
      annual_total: bal.annual_leave_total,
    });
  };

  const calculateDays = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.start_date || !formData.end_date || !formData.reason.trim()) {
      showError('Please fill in all fields');
      return;
    }

    const days = calculateDays(formData.start_date, formData.end_date);

    if (days <= 0) {
      showError('End date must be after start date');
      return;
    }

    const availableDays = getAvailableDays(formData.leave_type);
    if (days > availableDays) {
      showError(`Not enough ${formData.leave_type} leave balance`);
      return;
    }

    try {
      const { error } = await supabase.from('leave_requests').insert({
        employee_id: employee!.id,
        leave_type: formData.leave_type as any,
        start_date: formData.start_date,
        end_date: formData.end_date,
        reason: formData.reason.trim(),
        status: 'pending' as const,
      });

      if (error) throw error;

      showSuccess('Leave request submitted successfully');
      setShowModal(false);
      resetForm();
      await loadRequests();
    } catch (error: any) {
      showError(error.message || 'Failed to submit request');
    }
  };

  const approveRequest = async (requestId: string, leaveType: string, days: number) => {
    try {
      const request = requests.find(r => r.id === requestId);
      if (!request) throw new Error('Request not found');

      const { error: updateError } = await supabase
        .from('leave_requests')
        .update({ status: 'approved' as const, approved_by: employee!.id })
        .eq('id', requestId);

      if (updateError) throw updateError;

      const fieldMap: Record<string, string> = {
        casual: 'casual_leave_used',
        sick: 'sick_leave_used',
        annual: 'annual_leave_used',
      };

      const field = fieldMap[leaveType];
      // We need to fetch the employee's balance first to update it
      const { data: empBalance, error: fetchError } = await supabase
        .from('leave_balance')
        .select('*')
        .eq('employee_id', request.employee_id)
        .eq('year', new Date().getFullYear())
        .limit(1)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (field && empBalance) {
        const currentUsed = empBalance[field as keyof LeaveBalance] as number;
        const { error: balanceError } = await supabase
          .from('leave_balance')
          .update({ [field]: currentUsed + days })
          .eq('id', empBalance.id);

        if (balanceError) throw balanceError;
      }

      if (request.employee?.name && request.employee?.name !== 'N/A') {
        const emailData = {
          employeeEmail: (request.employee as any).email || '',
          employeeName: request.employee.name,
          leaveType,
          startDate: request.start_date,
          endDate: request.end_date,
          days,
          status: 'approved' as const,
          approverName: employee!.name,
          reason: request.reason
        };

        supabase.functions.invoke('leave-approval-email', {
          body: emailData
        }).catch(err => console.error('Failed to send email:', err));
      }

      showSuccess('Leave request approved');
      await loadData();
    } catch (error: any) {
      showError(error.message || 'Failed to approve request');
    }
  };

  const rejectRequest = async (requestId: string) => {
    try {
      const request = requests.find(r => r.id === requestId);
      if (!request) throw new Error('Request not found');

      const { error } = await supabase
        .from('leave_requests')
        .update({ status: 'rejected' as const, approved_by: employee!.id })
        .eq('id', requestId);

      if (error) throw error;

      if (request.employee?.name && request.employee?.name !== 'N/A') {
        const emailData = {
          employeeEmail: (request.employee as any).email || '',
          employeeName: request.employee.name,
          leaveType: request.leave_type,
          startDate: request.start_date,
          endDate: request.end_date,
          days: calculateDays(request.start_date, request.end_date),
          status: 'rejected' as const,
          approverName: employee!.name,
          reason: request.reason
        };

        supabase.functions.invoke('leave-approval-email', {
          body: emailData
        }).catch(err => console.error('Failed to send email:', err));
      }

      showSuccess('Leave request rejected');
      await loadRequests();
    } catch (error: any) {
      showError(error.message || 'Failed to reject request');
    }
  };

  const resetForm = () => {
    setFormData({
      leave_type: 'casual',
      start_date: '',
      end_date: '',
      reason: '',
    });
  };

  const getAvailableDays = (type: string) => {
    if (!balance) return 0;
    switch (type) {
      case 'casual':
        return balance.casual_leave_total - balance.casual_leave_used;
      case 'sick':
        return balance.sick_leave_total - balance.sick_leave_used;
      case 'annual':
        return balance.annual_leave_total - balance.annual_leave_used;
      default:
        return 0;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-700';
      case 'rejected': return 'bg-red-100 text-red-700';
      case 'pending': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-200';
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300';
    }
  };

  const canApprove = ['Admin', 'HR', 'Manager'].includes(employee?.role || '');

  const filteredBalances = allBalances.filter(b =>
    b.employee?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.employee?.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-8 h-8 text-blue-600" />
            Leave Management
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Track and manage leave requests and balances</p>
        </div>
        <div className="flex items-center gap-3">
          {showAdminTabs && (
            <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab('my_leave')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'my_leave'
                  ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Requests
              </button>
              <button
                onClick={() => setActiveTab('manage_balances')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'manage_balances'
                  ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Manage Balances
              </button>
            </div>
          )}
          {activeTab === 'my_leave' && (
            <>
              <ExportButton
                data={requests.map(req => ({
                  employee: req.employee?.name || 'N/A',
                  type: req.leave_type,
                  start_date: new Date(req.start_date).toLocaleDateString(),
                  end_date: new Date(req.end_date).toLocaleDateString(),
                  days: calculateDays(req.start_date, req.end_date),
                  status: req.status,
                  reason: req.reason
                }))}
                filename="leave-requests"
                title="Leave Requests"
              />
              {!['Admin', 'Manager'].includes(employee?.role || '') && (
                <button
                  onClick={() => setShowModal(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Request Leave
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {activeTab === 'my_leave' ? (
        <>
          {balance && !['Admin', 'Manager'].includes(employee?.role || '') && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { type: 'Casual Leave', total: balance.casual_leave_total, used: balance.casual_leave_used, color: 'blue' },
                { type: 'Sick Leave', total: balance.sick_leave_total, used: balance.sick_leave_used, color: 'red' },
                { type: 'Annual Leave', total: balance.annual_leave_total, used: balance.annual_leave_used, color: 'green' },
              ].map(({ type, total, used, color }) => {
                const available = total - used;
                const percentage = (used / total) * 100;

                return (
                  <div key={type} className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">{type}</h3>
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-3xl font-bold text-slate-900 dark:text-white">{available}</span>
                      <span className="text-sm text-slate-500 dark:text-slate-400">/ {total} days</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 mb-2">
                      <div
                        className={`h-2 rounded-full transition-all ${color === 'blue' ? 'bg-blue-600' :
                          color === 'red' ? 'bg-red-600' :
                            color === 'green' ? 'bg-green-600' : 'bg-slate-600'
                          }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{used} days used</p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="font-semibold text-slate-900 dark:text-white">Leave Requests</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    {canApprove && (
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Employee</th>
                    )}
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Dates</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Days</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Reason</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Status</th>
                    {canApprove && (
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {requests.map((request) => {
                    const days_count = calculateDays(request.start_date, request.end_date);
                    return (
                      <tr key={request.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                        {canApprove && (
                          <td className="px-6 py-4">
                            <div>
                              <p className="font-medium text-slate-900 dark:text-white">{request.employee?.name}</p>
                              <p className="text-sm text-slate-500 dark:text-slate-400">{request.employee?.role}</p>
                            </div>
                          </td>
                        )}
                        <td className="px-6 py-4">
                          <span className="capitalize font-medium text-slate-900 dark:text-white">{request.leave_type}</span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                          {new Date(request.start_date).toLocaleDateString()} - {new Date(request.end_date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">{days_count}</td>
                        <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400 max-w-xs truncate">{request.reason}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                            {request.status}
                          </span>
                        </td>
                        {canApprove && (
                          <td className="px-6 py-4">
                            {request.status === 'pending' && (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => approveRequest(request.id, request.leave_type, days_count)}
                                  className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                  title="Approve"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => rejectRequest(request.id)}
                                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Reject"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                            {request.status !== 'pending' && request.approver && (
                              <p className="text-sm text-slate-500 dark:text-slate-400">By {request.approver.name}</p>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {requests.length === 0 && (
                <div className="text-center py-12">
                  <Calendar className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                  <p className="text-slate-600">No leave requests yet</p>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search employees..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Employee</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Casual Leave</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Sick Leave</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Annual Leave</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {filteredBalances.map((bal) => (
                  <tr key={bal.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                          <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">{bal.employee?.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{bal.employee?.department || 'No Dept'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {editingBalance === bal.id ? (
                        <input
                          type="number"
                          value={editForm.casual_total}
                          onChange={(e) => setEditForm({ ...editForm, casual_total: parseInt(e.target.value) || 0 })}
                          className="w-20 px-2 py-1 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                        />
                      ) : (
                        <div className="text-sm">
                          <span className="font-medium text-slate-900 dark:text-white">{bal.casual_leave_total - bal.casual_leave_used}</span>
                          <span className="text-slate-500 dark:text-slate-400"> / {bal.casual_leave_total}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {editingBalance === bal.id ? (
                        <input
                          type="number"
                          value={editForm.sick_total}
                          onChange={(e) => setEditForm({ ...editForm, sick_total: parseInt(e.target.value) || 0 })}
                          className="w-20 px-2 py-1 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                        />
                      ) : (
                        <div className="text-sm">
                          <span className="font-medium text-slate-900 dark:text-white">{bal.sick_leave_total - bal.sick_leave_used}</span>
                          <span className="text-slate-500 dark:text-slate-400"> / {bal.sick_leave_total}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {editingBalance === bal.id ? (
                        <input
                          type="number"
                          value={editForm.annual_total}
                          onChange={(e) => setEditForm({ ...editForm, annual_total: parseInt(e.target.value) || 0 })}
                          className="w-20 px-2 py-1 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                        />
                      ) : (
                        <div className="text-sm">
                          <span className="font-medium text-slate-900 dark:text-white">{bal.annual_leave_total - bal.annual_leave_used}</span>
                          <span className="text-slate-500 dark:text-slate-400"> / {bal.annual_leave_total}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {editingBalance === bal.id ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleUpdateBalance(bal.id)}
                            className="p-1 text-green-600 hover:bg-green-50 rounded"
                            title="Save"
                          >
                            <Save className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditingBalance(null)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => startEditing(bal)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                          title="Edit Quota"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-xl font-bold text-slate-900">Request Leave</h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Leave Type</label>
                <select
                  value={formData.leave_type}
                  onChange={(e) => setFormData({ ...formData, leave_type: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="casual">Casual Leave ({getAvailableDays('casual')} available)</option>
                  <option value="sick">Sick Leave ({getAvailableDays('sick')} available)</option>
                  <option value="annual">Annual Leave ({getAvailableDays('annual')} available)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Start Date</label>
                <input
                  type="date"
                  min={new Date(new Date().getTime() - (new Date().getTimezoneOffset() * 60000)).toISOString().split('T')[0]}
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">End Date</label>
                <input
                  type="date"
                  min={formData.start_date || new Date(new Date().getTime() - (new Date().getTimezoneOffset() * 60000)).toISOString().split('T')[0]}
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {formData.start_date && formData.end_date && (
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-900">
                    Total days: <span className="font-semibold">{calculateDays(formData.start_date, formData.end_date)}</span>
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Reason</label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={3}
                  placeholder="Please provide a reason for your leave..."
                  required
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Submit Request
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
