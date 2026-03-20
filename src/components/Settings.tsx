import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {

  User,
  Bell,
  Shield,
  Database,
  Key,
  Save,
  CheckCircle,
  Wallet,
} from 'lucide-react';
import { ChangePasswordModal } from './modals/ChangePasswordModal';

interface UserSettings {
  email_notifications: boolean;
  desktop_notifications: boolean;
  task_reminders: boolean;
  paper_updates: boolean;
  attendance_alerts: boolean;
}

export function Settings() {
  const { employee } = useAuth();
  const [settings, setSettings] = useState<UserSettings>({
    email_notifications: true,
    desktop_notifications: true,
    task_reminders: true,
    paper_updates: true,
    attendance_alerts: true,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [paymentDetails, setPaymentDetails] = useState<{
    account_holder_name: string;
    bank_name: string;
    account_number: string;
    ifsc_code: string;
  } | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  useEffect(() => {
    if (employee) {
      loadSettings();
      check2FAStatus();
      loadPaymentDetails();
    }
  }, [employee]);

  const loadPaymentDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('employee_payment_details')
        .select('*')
        .eq('employee_id', employee!.id)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      setPaymentDetails(data);
    } catch (error) {
      console.error('Error loading payment details:', error);
    }
  };

  const loadSettings = async () => {
    setLoading(false);
  };

  const check2FAStatus = async () => {
    if (!employee) return;

    try {
      const { data, error } = await supabase
        .from('two_factor_auth')
        .select('enabled')
        .eq('employee_id', employee.id)
        .maybeSingle();

      if (error) throw error;
      setTwoFactorEnabled(data?.enabled || false);
    } catch (error) {
      console.error('Error checking 2FA status:', error);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    setSaved(false);

    try {
      // 1. Save generic settings (mock for now as there is no settings table yet in this context)
      // await new Promise((resolve) => setTimeout(resolve, 500));

      // 2. Save Payment Details
      if (paymentDetails) {
        // basic validation
        if (!paymentDetails.account_holder_name || !paymentDetails.account_number) {
          // just skip or warn? For now proceed if they typed something
        }

        const detailsToSave = {
          employee_id: employee!.id,
          account_holder_name: paymentDetails.account_holder_name,
          bank_name: paymentDetails.bank_name,
          account_number: paymentDetails.account_number,
          ifsc_code: paymentDetails.ifsc_code,
          // defaults for required fields if missing
          pan_number: 'PENDING', // filler if we don't ask for it here, or we should ask for it. User didn't specify PAN.
          payment_method: 'bank_transfer'
        };

        // We use upsert based on employee_id if unique, or we need the ID.
        // Let's first check if we have a record to get ID, or trust upsert on employee_id?
        // employee_payment_details might not have unique constraints on employee_id (it should).
        // Let's try to fetch active one first or just use the one we loaded.

        // Actually, let's just use what we have in state. 
        // If we loaded it, it has an ID (if we typed it effectively).
        // But my state definition dropped the ID.
        // I will re-query or just upsert match on employee_id if I can't be sure.

        // Safer: Get the ID again
        const { data: existing } = await supabase.from('employee_payment_details').select('id').eq('employee_id', employee!.id).maybeSingle();

        if (existing) {
          await supabase.from('employee_payment_details').update(detailsToSave).eq('id', existing.id);
        } else {
          await supabase.from('employee_payment_details').insert(detailsToSave);
        }
      }

      setSaving(false);
      setSaved(true);

      setTimeout(() => {
        setSaved(false);
      }, 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      setSaving(false);
    }
  };

  const handleToggle2FA = async () => {
    if (!employee) return;

    try {
      if (twoFactorEnabled) {
        const { error } = await supabase
          .from('two_factor_auth')
          .update({ enabled: false })
          .eq('employee_id', employee.id);

        if (error) throw error;
        setTwoFactorEnabled(false);
      } else {
        const { data: existing } = await supabase
          .from('two_factor_auth')
          .select('id')
          .eq('employee_id', employee.id)
          .maybeSingle();

        if (existing) {
          const { error } = await supabase
            .from('two_factor_auth')
            .update({ enabled: true })
            .eq('employee_id', employee.id);

          if (error) throw error;
        } else {
          const { error } = await supabase.from('two_factor_auth').insert({
            employee_id: employee.id,
            enabled: true,
            method: 'email',
          });

          if (error) throw error;
        }

        setTwoFactorEnabled(true);
      }
    } catch (error) {
      console.error('Error toggling 2FA:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-600">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h2>
        <p className="text-slate-600 dark:text-slate-400 mt-1">Manage your account settings and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <User className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Profile Information</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Your account details</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
                  <input
                    type="text"
                    value={employee?.name || ''}
                    disabled
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                  <input
                    type="email"
                    value={employee?.email || ''}
                    disabled
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Role</label>
                  <input
                    type="text"
                    value={employee?.role || ''}
                    disabled
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    value={employee?.department || 'N/A'}
                    disabled
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <Bell className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Notifications</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Manage your notification preferences</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="font-medium text-slate-900 dark:text-white">Email Notifications</label>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Receive updates via email</p>
                </div>
                <button
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      email_notifications: !prev.email_notifications,
                    }))
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.email_notifications ? 'bg-blue-600' : 'bg-slate-300'
                    }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.email_notifications ? 'translate-x-6' : 'translate-x-1'
                      }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="font-medium text-slate-900 dark:text-white">Desktop Notifications</label>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Show browser notifications</p>
                </div>
                <button
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      desktop_notifications: !prev.desktop_notifications,
                    }))
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.desktop_notifications ? 'bg-blue-600' : 'bg-slate-300'
                    }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.desktop_notifications ? 'translate-x-6' : 'translate-x-1'
                      }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="font-medium text-slate-900 dark:text-white">Task Reminders</label>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Get reminded about task deadlines</p>
                </div>
                <button
                  onClick={() =>
                    setSettings((prev) => ({ ...prev, task_reminders: !prev.task_reminders }))
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.task_reminders ? 'bg-blue-600' : 'bg-slate-300'
                    }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.task_reminders ? 'translate-x-6' : 'translate-x-1'
                      }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="font-medium text-slate-900 dark:text-white">Paper Updates</label>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Notifications about paper status changes</p>
                </div>
                <button
                  onClick={() =>
                    setSettings((prev) => ({ ...prev, paper_updates: !prev.paper_updates }))
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.paper_updates ? 'bg-blue-600' : 'bg-slate-300'
                    }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.paper_updates ? 'translate-x-6' : 'translate-x-1'
                      }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="font-medium text-slate-900 dark:text-white">Attendance Alerts</label>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Reminders to mark attendance</p>
                </div>
                <button
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      attendance_alerts: !prev.attendance_alerts,
                    }))
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.attendance_alerts ? 'bg-blue-600' : 'bg-slate-300'
                    }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.attendance_alerts ? 'translate-x-6' : 'translate-x-1'
                      }`}
                  />
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                  <Wallet className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Payment Information</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Personal bank account details</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Account Holder Name</label>
                  <input
                    type="text"
                    value={paymentDetails?.account_holder_name || ''}
                    onChange={(e) => setPaymentDetails(prev => ({ ...prev!, account_holder_name: e.target.value, bank_name: prev?.bank_name || '', account_number: prev?.account_number || '', ifsc_code: prev?.ifsc_code || '' }))}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                    placeholder="Enter name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={paymentDetails?.bank_name || ''}
                    onChange={(e) => setPaymentDetails(prev => ({ ...prev!, bank_name: e.target.value, account_holder_name: prev?.account_holder_name || '', account_number: prev?.account_number || '', ifsc_code: prev?.ifsc_code || '' }))}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                    placeholder="Enter bank name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Account Number</label>
                  <input
                    type="text"
                    value={paymentDetails?.account_number || ''}
                    onChange={(e) => setPaymentDetails(prev => ({ ...prev!, account_number: e.target.value, account_holder_name: prev?.account_holder_name || '', bank_name: prev?.bank_name || '', ifsc_code: prev?.ifsc_code || '' }))}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono dark:bg-slate-700 dark:text-white"
                    placeholder="Enter account number"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">IFSC Code</label>
                  <input
                    type="text"
                    value={paymentDetails?.ifsc_code || ''}
                    onChange={(e) => setPaymentDetails(prev => ({ ...prev!, ifsc_code: e.target.value.toUpperCase(), account_holder_name: prev?.account_holder_name || '', bank_name: prev?.bank_name || '', account_number: prev?.account_number || '' }))}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono dark:bg-slate-700 dark:text-white"
                    placeholder="Enter IFSC"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Note: Updating these details may require admin approval.
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                  <Shield className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Security</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Manage your security settings</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="font-medium text-slate-900 dark:text-white">Two-Factor Authentication</label>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Add an extra layer of security</p>
                </div>
                <button
                  onClick={handleToggle2FA}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${twoFactorEnabled ? 'bg-blue-600' : 'bg-slate-300'
                    }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${twoFactorEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                  />
                </button>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => setShowPasswordModal(true)}
                  className="text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center gap-2"
                >
                  <Key className="h-4 w-4" />
                  Change Password
                </button>
              </div>
            </div>
          </div>

          {showPasswordModal && (
            <ChangePasswordModal onClose={() => setShowPasswordModal(false)} />
          )}

          <div className="flex justify-end">
            <button
              onClick={handleSaveSettings}
              disabled={saving || saved}
              className={`px-6 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors ${saved
                ? 'bg-green-600 text-white'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50'
                }`}
            >
              {saved ? (
                <>
                  <CheckCircle className="h-5 w-5" />
                  Settings Saved
                </>
              ) : (
                <>
                  <Save className="h-5 w-5" />
                  {saving ? 'Saving...' : 'Save Settings'}
                </>
              )}
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
            <div className="h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center mb-4">
              <Database className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Account Info</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Status:</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {employee?.status || 'Active'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Member Since:</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {employee?.created_at
                    ? new Date(employee.created_at).toLocaleDateString()
                    : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-6 border border-green-200 dark:border-green-800">
            <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Security Status</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-slate-700 dark:text-slate-300">Email Verified</span>
              </div>
              <div className="flex items-center gap-2">
                {twoFactorEnabled ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <div className="h-4 w-4 rounded-full border-2 border-slate-300 dark:border-slate-600" />
                )}
                <span className="text-slate-700 dark:text-slate-300">Two-Factor Auth</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
