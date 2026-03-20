import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useToast } from '../contexts/ToastContext';
import { Shield, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import type { Database } from '../lib/database.types';

type PaymentDetails = Database['public']['Tables']['employee_payment_details']['Row'] & {
  approver?: {
    name: string;
  };
};

export function PaymentDetails() {
  const { employee } = useAuth();
  const { success: showSuccess, error: showError } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
  const [allDetails, setAllDetails] = useState<PaymentDetails[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    account_holder_name: '',
    bank_name: '',
    account_number: '',
    ifsc_code: '',
    pan_number: '',
    upi_id: '',
    payment_method: 'bank_transfer'
  });

  const canManagePayments = ['Admin', 'Manager', 'HR'].includes(employee?.role || '');

  // Users can only edit if they are Admin/HR OR if they are an employee adding details for the first time.
  // Once details exist, only Admin/HR can edit. Managers cannot edit after submission (treated as normal employees for their own details).
  const canEdit = ['Admin', 'HR'].includes(employee?.role || '') || !paymentDetails;

  useEffect(() => {
    if (employee) {
      loadPaymentDetails();
      if (canManagePayments) {
        loadAllPaymentDetails();
      }
    }
  }, [employee]);

  const loadPaymentDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('employee_payment_details')
        .select('*, approver:employees!approved_by(name)')
        .eq('employee_id', employee!.id)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;

      setPaymentDetails(data);
      if (data) {
        setFormData({
          account_holder_name: data.account_holder_name,
          bank_name: data.bank_name,
          account_number: data.account_number,
          ifsc_code: data.ifsc_code,
          pan_number: data.pan_number,
          upi_id: data.upi_id || '',
          payment_method: data.payment_method
        });
      }
    } catch (error: any) {
      console.error('Error loading payment details:', error);
      showError('Failed to load payment details');
    } finally {
      setLoading(false);
    }
  };

  const loadAllPaymentDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('employee_payment_details')
        .select(`
          *,
          employee:employees!employee_id(name, email, department),
          approver:employees!approved_by(name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAllDetails(data || []);
    } catch (error: any) {
      console.error('Error loading all payment details:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.account_holder_name || !formData.bank_name || !formData.account_number || !formData.ifsc_code || !formData.pan_number) {
      showError('Please fill in all required fields');
      return;
    }

    setSaving(true);
    try {
      if (paymentDetails) {
        if (!canEdit) {
          showError('You cannot edit payment details once submitted.');
          setSaving(false);
          return;
        }

        if (paymentDetails.status !== 'pending') {
          showError('Cannot update approved or rejected payment details');
          return;
        }

        const { error } = await supabase
          .from('employee_payment_details')
          .update({
            ...formData,
            status: 'pending' as const,
            approved_by: null,
            approved_at: null,
            rejection_reason: null
          })
          .eq('id', paymentDetails.id);

        if (error) throw error;
        showSuccess('Payment details updated successfully');
      } else {
        const { error } = await supabase
          .from('employee_payment_details')
          .insert({
            employee_id: employee!.id,
            ...formData,
            status: 'pending' as const
          });

        if (error) throw error;
        showSuccess('Payment details submitted for approval');
      }

      setIsEditing(false);
      await loadPaymentDetails();
      if (canManagePayments) {
        await loadAllPaymentDetails();
      }
    } catch (error: any) {
      console.error('Error saving payment details:', error);
      showError(error.message || 'Failed to save payment details');
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (detailsId: string) => {
    try {
      const { error } = await supabase
        .from('employee_payment_details')
        .update({
          status: 'approved' as const,
          approved_by: employee!.id,
          approved_at: new Date().toISOString()
        })
        .eq('id', detailsId);

      if (error) throw error;
      showSuccess('Payment details approved');
      await loadAllPaymentDetails();
    } catch (error: any) {
      console.error('Error approving payment details:', error);
      showError('Failed to approve payment details');
    }
  };

  const handleReject = async (detailsId: string, reason: string) => {
    if (!reason.trim()) {
      showError('Please provide a rejection reason');
      return;
    }

    try {
      const { error } = await supabase
        .from('employee_payment_details')
        .update({
          status: 'rejected' as const,
          approved_by: employee!.id,
          approved_at: new Date().toISOString(),
          rejection_reason: reason
        })
        .eq('id', detailsId);

      if (error) throw error;
      showSuccess('Payment details rejected');
      await loadAllPaymentDetails();
    } catch (error: any) {
      console.error('Error rejecting payment details:', error);
      showError('Failed to reject payment details');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'rejected':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'pending':
        return <Clock className="w-5 h-5 text-amber-600" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-amber-100 text-amber-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  const maskAccountNumber = (accountNumber: string) => {
    if (!accountNumber || accountNumber.length < 4) return accountNumber;
    return '****' + accountNumber.slice(-4);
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
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Payment Details</h2>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            {canManagePayments ? 'Manage employee payment information' : 'Manage your payment information'}
          </p>
        </div>
      </div>

      {!canManagePayments && (
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Your Payment Information</h3>
            {paymentDetails && !isEditing && paymentDetails.status === 'pending' && canEdit && (
              <button
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Edit Details
              </button>
            )}
            {!paymentDetails && !isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Add Payment Details
              </button>
            )}
            {paymentDetails && !canEdit && (
              <span className="text-sm text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-600">
                Edits locked for security
              </span>
            )}
          </div>

          {paymentDetails && !isEditing ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                {getStatusIcon(paymentDetails.status)}
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(paymentDetails.status)}`}>
                  {paymentDetails.status.toUpperCase()}
                </span>
                {paymentDetails.status === 'approved' && paymentDetails.approved_at && (
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    Approved on {new Date(paymentDetails.approved_at).toLocaleDateString()}
                  </span>
                )}
              </div>

              {paymentDetails.status === 'rejected' && paymentDetails.rejection_reason && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-red-900 dark:text-red-200">Rejection Reason</p>
                      <p className="text-red-700 dark:text-red-300 text-sm mt-1">{paymentDetails.rejection_reason}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Account Holder Name</label>
                  <p className="mt-1 text-slate-900 dark:text-white">{paymentDetails.account_holder_name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Bank Name</label>
                  <p className="mt-1 text-slate-900 dark:text-white">{paymentDetails.bank_name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Account Number</label>
                  <p className="mt-1 text-slate-900 dark:text-white font-mono">{maskAccountNumber(paymentDetails.account_number)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">IFSC Code</label>
                  <p className="mt-1 text-slate-900 dark:text-white font-mono">{paymentDetails.ifsc_code}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">PAN Number</label>
                  <p className="mt-1 text-slate-900 dark:text-white font-mono">{paymentDetails.pan_number}</p>
                </div>
                {paymentDetails.upi_id && (
                  <div>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">UPI ID</label>
                    <p className="mt-1 text-slate-900 dark:text-white">{paymentDetails.upi_id}</p>
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Payment Method</label>
                  <p className="mt-1 text-slate-900 dark:text-white capitalize">{paymentDetails.payment_method.replace('_', ' ')}</p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Account Holder Name *
                  </label>
                  <input
                    type="text"
                    value={formData.account_holder_name}
                    onChange={(e) => setFormData({ ...formData, account_holder_name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Bank Name *
                  </label>
                  <input
                    type="text"
                    value={formData.bank_name}
                    onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    account Number *
                  </label>
                  <input
                    type="text"
                    value={formData.account_number}
                    onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono dark:bg-slate-700 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    IFSC Code *
                  </label>
                  <input
                    type="text"
                    value={formData.ifsc_code}
                    onChange={(e) => setFormData({ ...formData, ifsc_code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono dark:bg-slate-700 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    PAN Number *
                  </label>
                  <input
                    type="text"
                    value={formData.pan_number}
                    onChange={(e) => setFormData({ ...formData, pan_number: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono dark:bg-slate-700 dark:text-white"
                    maxLength={10}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    UPI ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.upi_id}
                    onChange={(e) => setFormData({ ...formData, upi_id: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                    placeholder="example@upi"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Payment Method *
                  </label>
                  <select
                    value={formData.payment_method}
                    onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                  >
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="upi">UPI</option>
                    <option value="check">Check</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  <Shield className="w-4 h-4" />
                  {saving ? 'Saving...' : paymentDetails ? 'Update Details' : 'Submit for Approval'}
                </button>
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-6 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400 flex items-start gap-2">
                <Shield className="w-4 h-4 flex-shrink-0 mt-0.5" />
                Your payment details will be submitted for approval by Admin or Manager
              </p>
            </form>
          )}
        </div>
      )}

      {canManagePayments && (
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-6 border-b border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">All Payment Details</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Review and approve employee payment information</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Account Holder
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Bank
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Payment Method
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                {allDetails.map((details) => (
                  <tr key={details.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          {(details as any).employee?.name || 'Unknown'}
                        </div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">
                          {(details as any).employee?.department || 'N/A'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                      {details.account_holder_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                      {details.bank_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white capitalize">
                      {details.payment_method.replace('_', ' ')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(details.status)}`}>
                        {getStatusIcon(details.status)}
                        {details.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {details.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApprove(details.id)}
                            className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 font-medium"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              const reason = prompt('Enter rejection reason:');
                              if (reason) handleReject(details.id, reason);
                            }}
                            className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 font-medium"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                      {details.status !== 'pending' && (
                        <span className="text-slate-400">No actions</span>
                      )}
                    </td>
                  </tr>
                ))}
                {allDetails.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-slate-500 dark:text-slate-400">
                      No payment details submitted yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
