import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { UserPlus, CheckCircle, Clock, FileText, Users, CreditCard, FileCheck, User, Upload, X } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Employee = Database['public']['Tables']['employees']['Row'];
type Onboarding = Database['public']['Tables']['hr_onboarding']['Row'] & {
  employee?: Employee;
};

export function HROnboarding() {
  const { employee: currentUser } = useAuth();
  const { success, error: showError } = useToast();
  const [onboardings, setOnboardings] = useState<Onboarding[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [uploading, setUploading] = useState(false);

  // File states
  const [files, setFiles] = useState<{
    adhar: File | null;
    pan: File | null;
    license: File | null;
  }>({
    adhar: null,
    pan: null,
    license: null
  });

  // Combined Form Data
  const [formData, setFormData] = useState({
    // Employee Basics
    name: '',
    email: '',
    phone: '',
    department: '',
    role: 'Employee' as 'Admin' | 'HR' | 'Manager' | 'Team Lead' | 'Employee' | 'Intern',
    status: 'probation' as 'active' | 'probation',

    // Documents (Numbers)
    adhar_number: '',
    pan_number: '',
    driving_license: '',

    // Bank Details
    bank_name: '',
    bank_account_no: '',
    bank_account_holder_name: '',
    ifsc_code: '',

    // Onboarding Specifics
    joining_date: '',
    probation_end_date: '',
    notes: ''
  });

  const canManageOnboarding = currentUser?.role === 'HR' || currentUser?.role === 'Manager' || currentUser?.role === 'Admin';

  useEffect(() => {
    if (currentUser && canManageOnboarding) {
      loadData();
    }
  }, [currentUser]);

  const loadData = async () => {
    try {
      const { data, error } = await supabase
        .from('hr_onboarding')
        .select(`
          *,
          employee:employees(*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOnboardings(data || []);
    } catch (error) {
      console.error('Error loading data:', error);
      showError('Failed to load onboarding data');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (type: 'adhar' | 'pan' | 'license', file: File | null) => {
    setFiles(prev => ({ ...prev, [type]: file }));
  };

  const uploadFile = async (file: File, path: string) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `${path}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('hr_documents')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('hr_documents')
      .getPublicUrl(filePath);

    return publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.joining_date) {
      showError('Please fill in all required fields');
      return;
    }

    try {
      setUploading(true);

      // 1. Upload files first if they exist
      let adharUrl = null;
      let panUrl = null;
      let licenseUrl = null;

      if (files.adhar) {
        adharUrl = await uploadFile(files.adhar, 'adhar');
      }
      if (files.pan) {
        panUrl = await uploadFile(files.pan, 'pan');
      }
      if (files.license) {
        licenseUrl = await uploadFile(files.license, 'license');
      }

      // 2. Create the Employee Record
      const { data: existingUser } = await supabase
        .from('employees')
        .select('id')
        .eq('email', formData.email)
        .single();

      let employeeId = existingUser?.id;

      if (!employeeId) {
        const { data: newEmployee, error: empError } = await supabase
          .from('employees')
          .insert([{
            name: formData.name,
            email: formData.email,
            phone: formData.phone || null,
            department: formData.department || null,
            role: formData.role,
            status: formData.status
          }])
          .select()
          .single();

        if (empError) throw empError;
        employeeId = newEmployee.id;
      }

      // 3. Create Onboarding Record
      // We store document links in both individual columns (if they exist) and a JSON blob in documents_url for safety
      const documentsJson = {
        urls: {
          adhar: adharUrl,
          pan: panUrl,
          license: licenseUrl
        },
        ids: {
          adhar: formData.adhar_number,
          pan: formData.pan_number,
          license: formData.driving_license
        }
      };

      const onboardingData: any = {
        employee_id: employeeId,
        joining_date: formData.joining_date,
        probation_end_date: formData.probation_end_date || null,
        notes: formData.notes || null,
        status: 'in_progress',
        documents_url: JSON.stringify(documentsJson),
        // Try to safe specific columns if the SQL migration happened
        adhar_number: formData.adhar_number || null,
        pan_number: formData.pan_number || null,
        driving_license: formData.driving_license || null,
        adhar_card_url: adharUrl,
        pan_card_url: panUrl,
        driving_license_url: licenseUrl,
        // We'll also try to save bank info here for legacy support if needed, but primary is new table
        bank_name: formData.bank_name || null,
        bank_account_no: formData.bank_account_no || null,
        bank_account_holder_name: formData.bank_account_holder_name || null,
        ifsc_code: formData.ifsc_code || null
      };

      const { error: onboardingError } = await supabase
        .from('hr_onboarding')
        .insert([onboardingData]);

      if (onboardingError) throw onboardingError;

      // 4. Save Payment Details to the correct table
      if (formData.bank_account_no && formData.ifsc_code) {
        const paymentData = {
          employee_id: employeeId,
          account_holder_name: formData.bank_account_holder_name || formData.name,
          bank_name: formData.bank_name,
          account_number: formData.bank_account_no,
          ifsc_code: formData.ifsc_code,
          pan_number: formData.pan_number || 'PENDING',
          payment_method: 'bank_transfer',
          status: 'pending'
        };

        const { error: paymentError } = await supabase
          .from('employee_payment_details')
          .upsert([paymentData]);

        if (paymentError) {
          console.error('Error saving payment details:', paymentError);
          // Don't throw here to avoid rolling back the main onboarding
          showError('Onboarding created but failed to save payment details.');
        }
      }

      // Send Welcome Email
      try {
        await supabase.functions.invoke('welcome-email', {
          body: {
            email: formData.email,
            name: formData.name,
            role: formData.role
          }
        });
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError);
      }

      success('Employee onboarding started successfully');
      setFormData({
        name: '', email: '', phone: '', department: '', role: 'Employee', status: 'probation',
        adhar_number: '', pan_number: '', driving_license: '',
        bank_name: '', bank_account_no: '', ifsc_code: '', bank_account_holder_name: '',
        joining_date: '', probation_end_date: '', notes: ''
      });
      setFiles({ adhar: null, pan: null, license: null });
      setShowAddModal(false);
      loadData();
    } catch (error: any) {
      console.error('Error creating onboarding:', error);
      showError(error.message || 'Failed to create record');
    } finally {
      setUploading(false);
    }
  };

  const completeOnboarding = async (id: string) => {
    try {
      const { error } = await supabase
        .from('hr_onboarding')
        .update({ status: 'completed' })
        .eq('id', id);

      if (error) throw error;
      success('Onboarding marked as completed');
      loadData();
    } catch (error: any) {
      console.error('Error completing onboarding:', error);
      showError(error.message || 'Failed to update onboarding');
    }
  };

  if (!canManageOnboarding) return null; // Or access denied UI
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
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">HR Onboarding</h2>
          <p className="text-slate-600 dark:text-slate-300 mt-1">Manage employee onboarding and documentation</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2.5 rounded-lg transition-all shadow-lg hover:shadow-xl"
        >
          <UserPlus className="w-5 h-5" />
          New Onboarding
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-100">In Progress</h3>
            <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-blue-900 dark:text-white">
            {onboardings.filter(o => o.status === 'in_progress').length}
          </p>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-green-900 dark:text-green-100">Completed</h3>
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-900 dark:text-white">
            {onboardings.filter(o => o.status === 'completed').length}
          </p>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-100">Total Records</h3>
            <Users className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="text-3xl font-bold text-amber-900 dark:text-white">{onboardings.length}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <h3 className="text-xl font-semibold text-slate-900 dark:text-white">Onboarding Records</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-700/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">Joining Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {onboardings.map((record) => (
                <tr key={record.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="bg-blue-100 dark:bg-blue-900/50 p-2 rounded-full">
                        <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">{record.employee?.name || 'Unknown'}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{record.employee?.email || ''}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300">
                    {record.joining_date ? new Date(record.joining_date).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${record.status === 'completed'
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                      : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                      }`}>
                      {record.status === 'completed' ? 'Completed' : 'In Progress'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {record.status === 'in_progress' && (
                      <button
                        onClick={() => completeOnboarding(record.id)}
                        className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300 font-medium"
                      >
                        Mark Complete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {onboardings.length === 0 && (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600 dark:text-slate-400">No onboarding records found</p>
            </div>
          )}
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white">New Employee Onboarding</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-8">
              {/* Section 1: Employee Details */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <User className="w-5 h-5 text-blue-600" />
                  <h4 className="text-lg font-medium text-slate-900 dark:text-white">Employee Details</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                    <input type="text" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="John Doe" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email *</label>
                    <input type="email" required value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="john@example.com" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone</label>
                    <input type="tel" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="+1..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label>
                    <input type="text" value={formData.department} onChange={e => setFormData({ ...formData, department: e.target.value })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="Engineering" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Role *</label>
                    <select value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value as any })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white">
                      <option value="Employee">Employee</option>
                      <option value="Intern">Intern</option>
                      <option value="Team Lead">Team Lead</option>
                      <option value="Manager">Manager</option>
                      <option value="HR">HR</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
                    <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as any })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white">
                      <option value="probation">Probation</option>
                      <option value="active">Active</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Documents */}
              <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
                <div className="flex items-center gap-2 mb-4">
                  <FileCheck className="w-5 h-5 text-blue-600" />
                  <h4 className="text-lg font-medium text-slate-900 dark:text-white">Documents</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Adhar Card */}
                  <div className="space-y-3 p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-700/30">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Aadhar Card</label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => handleFileChange('adhar', e.target.files?.[0] || null)}
                        className="hidden"
                        id="file-adhar"
                      />
                      <label
                        htmlFor="file-adhar"
                        className={`block w-full text-center px-4 py-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${files.adhar ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300' : 'border-slate-300 dark:border-slate-600 hover:border-blue-400 dark:hover:border-blue-400 dark:text-slate-300'}`}
                      >
                        {files.adhar ? (
                          <div className="flex flex-col items-center justify-center gap-2">
                            <CheckCircle className="w-8 h-8 text-green-500" />
                            <span className="text-sm font-medium truncate max-w-[150px]">{files.adhar.name}</span>
                            <span className="text-xs text-green-600">Click to change</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Upload className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Upload Aadhar</span>
                            <span className="text-xs text-slate-400 dark:text-slate-500">PDF, JPG, PNG</span>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>

                  {/* PAN Card */}
                  <div className="space-y-3 p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-700/30">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">PAN Card</label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => handleFileChange('pan', e.target.files?.[0] || null)}
                        className="hidden"
                        id="file-pan"
                      />
                      <label
                        htmlFor="file-pan"
                        className={`block w-full text-center px-4 py-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${files.pan ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300' : 'border-slate-300 dark:border-slate-600 hover:border-blue-400 dark:hover:border-blue-400 dark:text-slate-300'}`}
                      >
                        {files.pan ? (
                          <div className="flex flex-col items-center justify-center gap-2">
                            <CheckCircle className="w-8 h-8 text-green-500" />
                            <span className="text-sm font-medium truncate max-w-[150px]">{files.pan.name}</span>
                            <span className="text-xs text-green-600">Click to change</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Upload className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Upload PAN</span>
                            <span className="text-xs text-slate-400 dark:text-slate-500">PDF, JPG, PNG</span>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>

                  {/* Driving License */}
                  <div className="space-y-3 p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-700/30">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Driving License</label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => handleFileChange('license', e.target.files?.[0] || null)}
                        className="hidden"
                        id="file-license"
                      />
                      <label
                        htmlFor="file-license"
                        className={`block w-full text-center px-4 py-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${files.license ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300' : 'border-slate-300 dark:border-slate-600 hover:border-blue-400 dark:hover:border-blue-400 dark:text-slate-300'}`}
                      >
                        {files.license ? (
                          <div className="flex flex-col items-center justify-center gap-2">
                            <CheckCircle className="w-8 h-8 text-green-500" />
                            <span className="text-sm font-medium truncate max-w-[150px]">{files.license.name}</span>
                            <span className="text-xs text-green-600">Click to change</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Upload className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Upload License</span>
                            <span className="text-xs text-slate-400 dark:text-slate-500">PDF, JPG, PNG</span>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Bank Details */}
              <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
                <div className="flex items-center gap-2 mb-4">
                  <CreditCard className="w-5 h-5 text-blue-600" />
                  <h4 className="text-lg font-medium text-slate-900 dark:text-white">Bank Details</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Account Holder Name</label>
                    <input type="text" value={formData.bank_account_holder_name} onChange={e => setFormData({ ...formData, bank_account_holder_name: e.target.value })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="Name on Passbook" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Bank Name</label>
                    <input type="text" value={formData.bank_name} onChange={e => setFormData({ ...formData, bank_name: e.target.value })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="SBI, HDFC..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Account Number</label>
                    <input type="text" value={formData.bank_account_no} onChange={e => setFormData({ ...formData, bank_account_no: e.target.value })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="0000..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">IFSC Code</label>
                    <input type="text" value={formData.ifsc_code} onChange={e => setFormData({ ...formData, ifsc_code: e.target.value })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="SBIN000..." />
                  </div>
                </div>
              </div>

              {/* Section 4: Onboarding Info */}
              <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <h4 className="text-lg font-medium text-slate-900 dark:text-white">Onboarding Info</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Joining Date *</label>
                    <input type="date" required value={formData.joining_date} onChange={e => setFormData({ ...formData, joining_date: e.target.value })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Probation End Date</label>
                    <input type="date" value={formData.probation_end_date} onChange={e => setFormData({ ...formData, probation_end_date: e.target.value })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                    <textarea rows={2} value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="Additional notes..." />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-6 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  disabled={uploading}
                  className="flex-1 px-4 py-3 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                  title="Close"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-3 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {uploading ? 'Processing...' : 'Start Onboarding'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
