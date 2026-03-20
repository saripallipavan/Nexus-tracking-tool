import { useState, useEffect } from 'react';
import { Calendar, FileText, TrendingUp, CheckCircle, AlertCircle, Plus, Edit2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ExportButton } from './ExportButton';

interface DailyWorkLog {
  id: string;
  employee_id: string;
  date: string;
  service: string;
  country_set: string[];
  data_collected: number;
  data_sent: number;
  clients_contacted: number;
  positive_clients: number;
  remarks: string;
  work_status: string;
  created_at: string;
  employee?: {
    name: string;
    email: string;
    role: string;
  };
}

interface WorkLogFormData {
  date: string;
  service: string;
  country_set: string[];
  data_collected: number;
  data_sent: number;
  clients_contacted: number;
  positive_clients: number;
  remarks: string;
  work_status: string;
}

const COMMON_SERVICES = [
  'Marketing journals',
  'Data collection',
  'Client outreach',
  'Research',
  'Analysis',
  'Reporting',
  'Other'
];

const COMMON_COUNTRIES = [
  'USA',
  'Japan',
  'UK',
  'Germany',
  'France',
  'Canada',
  'Australia',
  'India',
  'China'
];

interface DailyWorkLogProps {
  viewMode?: 'personal' | 'team';
}

export function DailyWorkLog({ viewMode = 'personal' }: DailyWorkLogProps) {
  const { employee } = useAuth();
  const { success: showSuccess, error: showError } = useToast();
  const [logs, setLogs] = useState<DailyWorkLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingLog, setEditingLog] = useState<DailyWorkLog | null>(null);
  const [streak, setStreak] = useState(0);
  const [tableExists, setTableExists] = useState(true);
  const [monthStats, setMonthStats] = useState({
    totalLogs: 0,
    avgDataCollected: 0,
    avgDataSent: 0,
    totalClientsContacted: 0,
    totalPositiveClients: 0,
    successRate: 0
  });

  // Helper to get local date in YYYY-MM-DD format
  const getLocalDate = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [formData, setFormData] = useState<WorkLogFormData>({
    date: getLocalDate(),
    service: '',
    country_set: [],
    data_collected: 0,
    data_sent: 0,
    clients_contacted: 0,
    positive_clients: 0,
    remarks: '',
    work_status: ''
  });

  const isManager = viewMode === 'team' && employee?.role && ['Admin', 'HR', 'Manager'].includes(employee.role);

  useEffect(() => {
    if (employee) {
      loadLogs();
      loadStreak();
    }
  }, [employee, viewMode]); // Added viewMode to dependencies

  useEffect(() => {
    if (logs.length > 0) {
      calculateMonthStats();
    }
  }, [logs]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      let query = supabase
        .from('daily_work_logs')
        .select(`
          *,
          employee:employees(name, email, role)
        `)
        .gte('date', thirtyDaysAgo.toISOString().split('T')[0])
        .order('date', { ascending: false });

      if (!isManager) {
        query = query.eq('employee_id', employee!.id);
      }

      const { data, error } = await query;

      if (error) {
        if (error.code === '42P01') {
          console.log('daily_work_logs table does not exist yet. Please run the migration.');
          setTableExists(false);
          setLogs([]);
        } else {
          throw error;
        }
      } else {
        setTableExists(true);
        setLogs(data || []);
      }
    } catch (error: any) {
      console.error('Error loading work logs:', error);
      showError('Unable to load work logs. Please ensure the database migration has been run.');
    } finally {
      setLoading(false);
    }
  };

  const loadStreak = async () => {
    try {
      const { data, error } = await supabase.rpc('get_work_log_streak', {
        emp_id: employee!.id
      } as any);

      if (error) {
        if (error.code === '42883') {
          console.log('get_work_log_streak function does not exist yet. Please run the migration.');
          setStreak(0);
        } else {
          throw error;
        }
      } else {
        setStreak(data || 0);
      }
    } catch (error: any) {
      console.error('Failed to load streak:', error);
      setStreak(0);
    }
  };

  const calculateMonthStats = () => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const monthLogs = logs.filter(log => {
      const logDate = new Date(log.date);
      return logDate.getMonth() === currentMonth && logDate.getFullYear() === currentYear;
    });

    const totalLogs = monthLogs.length;
    const totalDataCollected = monthLogs.reduce((sum, log) => sum + log.data_collected, 0);
    const totalDataSent = monthLogs.reduce((sum, log) => sum + log.data_sent, 0);
    const totalClientsContacted = monthLogs.reduce((sum, log) => sum + log.clients_contacted, 0);
    const totalPositiveClients = monthLogs.reduce((sum, log) => sum + log.positive_clients, 0);

    setMonthStats({
      totalLogs,
      avgDataCollected: totalLogs > 0 ? Math.round(totalDataCollected / totalLogs) : 0,
      avgDataSent: totalLogs > 0 ? Math.round(totalDataSent / totalLogs) : 0,
      totalClientsContacted,
      totalPositiveClients,
      successRate: totalClientsContacted > 0 ? Math.round((totalPositiveClients / totalClientsContacted) * 100) : 0
    });
  };

  const handleOpenModal = (log?: DailyWorkLog) => {
    if (log) {
      setEditingLog(log);
      setFormData({
        date: log.date,
        service: log.service,
        country_set: log.country_set,
        data_collected: log.data_collected,
        data_sent: log.data_sent,
        clients_contacted: log.clients_contacted,
        positive_clients: log.positive_clients,
        remarks: log.remarks,
        work_status: log.work_status
      });
    } else {
      setEditingLog(null);
      setFormData({
        date: getLocalDate(),
        service: '',
        country_set: [],
        data_collected: 0,
        data_sent: 0,
        clients_contacted: 0,
        positive_clients: 0,
        remarks: '',
        work_status: ''
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingLog(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.service.trim()) {
      showError('Please enter a service type');
      return;
    }

    if (formData.data_sent > formData.data_collected) {
      showError('Data sent cannot exceed data collected');
      return;
    }

    if (formData.positive_clients > formData.clients_contacted) {
      showError('Positive clients cannot exceed clients contacted');
      return;
    }

    // Removed future date validation as per request

    try {
      if (editingLog) {
        const { error } = await supabase
          .from('daily_work_logs')
          .update({
            service: formData.service,
            country_set: formData.country_set,
            data_collected: formData.data_collected,
            data_sent: formData.data_sent,
            clients_contacted: formData.clients_contacted,
            positive_clients: formData.positive_clients,
            remarks: formData.remarks,
            work_status: formData.work_status
          })
          .eq('id', editingLog.id);

        if (error) throw error;
        showSuccess('Work log updated successfully');
      } else {
        const { error } = await supabase
          .from('daily_work_logs')
          .insert({
            employee_id: employee!.id,
            date: formData.date,
            service: formData.service,
            country_set: formData.country_set,
            data_collected: formData.data_collected,
            data_sent: formData.data_sent,
            clients_contacted: formData.clients_contacted,
            positive_clients: formData.positive_clients,
            remarks: formData.remarks,
            work_status: formData.work_status
          });

        if (error) throw error;
        showSuccess('Work log submitted successfully');
      }

      handleCloseModal();
      await loadLogs();
      await loadStreak();
    } catch (error: any) {
      showError(error.message || 'Failed to save work log');
    }
  };

  const handleCountryToggle = (country: string) => {
    setFormData(prev => ({
      ...prev,
      country_set: prev.country_set.includes(country)
        ? prev.country_set.filter(c => c !== country)
        : [...prev.country_set, country]
    }));
  };

  const getTodayLog = () => {
    const today = getLocalDate();
    return logs.find(log => log.date === today);
  };

  const exportData = logs.map(log => ({
    Date: log.date,
    Employee: log.employee?.name || 'N/A',
    Service: log.service,
    'Country Set': log.country_set.join(', '),
    'Data Collected': log.data_collected,
    'Data Sent': log.data_sent,
    'Clients Contacted': log.clients_contacted,
    'Positive Clients': log.positive_clients,
    'Remarks': log.remarks,
    'Work Status': log.work_status
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const todayLog = getTodayLog();

  return (
    <div className="space-y-6">
      {!tableExists && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-yellow-900 dark:text-yellow-100 mb-1">
                Database Setup Required
              </h3>
              <p className="text-sm text-yellow-800 dark:text-yellow-200 mb-3">
                The Daily Work Log feature requires a database migration to be run first.
              </p>
              <div className="text-sm text-yellow-800 dark:text-yellow-200 space-y-2">
                <p className="font-medium">To set up:</p>
                <ol className="list-decimal list-inside space-y-1 ml-2">
                  <li>Open the file: <code className="bg-yellow-100 dark:bg-yellow-900 px-1 rounded">APPLY_THIS_MIGRATION.sql</code></li>
                  <li>Copy all content (including Part 5: Daily Work Logs)</li>
                  <li>Go to Supabase Dashboard → SQL Editor</li>
                  <li>Paste and click RUN</li>
                  <li>Refresh this page</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-blue-500" />
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Daily Work Log</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Track your daily work activities and progress
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {tableExists && (
            <>
              <ExportButton
                data={exportData}
                filename="daily-work-logs"
                title="Daily Work Logs"
              />
              {!isManager && (
                <button
                  onClick={() => handleOpenModal(todayLog)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  {todayLog ? <Edit2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  {todayLog ? "Update Today's Log" : "Log Today's Work"}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-slate-600 dark:text-slate-400">Streak</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{streak} days</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm text-slate-600 dark:text-slate-400">Logs This Month</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{monthStats.totalLogs}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <TrendingUp className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-slate-600 dark:text-slate-400">Avg Data Collected</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{monthStats.avgDataCollected}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
              <AlertCircle className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <p className="text-sm text-slate-600 dark:text-slate-400">Success Rate</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{monthStats.successRate}%</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {isManager ? 'Team Work Logs' : 'Your Work Logs'} (Last 30 Days)
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-900/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Date
                </th>
                {isManager && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Employee
                  </th>
                )}
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Service
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Countries
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Data
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Clients
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Status
                </th>
                {!isManager && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={isManager ? 7 : 8} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                    No work logs found. Start logging your daily work!
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                      {new Date(log.date).toLocaleDateString()}
                    </td>
                    {isManager && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                        {log.employee?.name || 'N/A'}
                      </td>
                    )}
                    <td className="px-6 py-4 text-sm text-slate-900 dark:text-white">
                      {log.service}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                      {log.country_set.join(', ') || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-900 dark:text-white">
                      <div className="space-y-1">
                        <div>Collected: {log.data_collected}</div>
                        <div>Sent: {log.data_sent}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-900 dark:text-white">
                      <div className="space-y-1">
                        <div>Contacted: {log.clients_contacted}</div>
                        <div>Positive: {log.positive_clients}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                      {log.work_status || 'N/A'}
                    </td>
                    {!isManager && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={() => handleOpenModal(log)}
                          className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                {editingLog ? 'Edit Work Log' : 'Log Daily Work'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Date *
                </label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Service Type *
                </label>
                <select
                  value={formData.service}
                  onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                  required
                >
                  <option value="">Select service</option>
                  {COMMON_SERVICES.map(service => (
                    <option key={service} value={service}>{service}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Countries
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {COMMON_COUNTRIES.map(country => (
                    <label key={country} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.country_set.includes(country)}
                        onChange={() => handleCountryToggle(country)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700 dark:text-slate-300">{country}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Data Collected
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.data_collected}
                    onChange={(e) => setFormData({ ...formData, data_collected: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Data Sent
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={formData.data_collected}
                    value={formData.data_sent}
                    onChange={(e) => setFormData({ ...formData, data_sent: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Clients Contacted
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.clients_contacted}
                    onChange={(e) => setFormData({ ...formData, clients_contacted: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Positive Clients
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={formData.clients_contacted}
                    value={formData.positive_clients}
                    onChange={(e) => setFormData({ ...formData, positive_clients: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Work Status
                </label>
                <input
                  type="text"
                  value={formData.work_status}
                  onChange={(e) => setFormData({ ...formData, work_status: e.target.value })}
                  placeholder="e.g., 0 mailings, Proposal sent"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Remarks / Follow-up
                </label>
                <textarea
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  rows={4}
                  placeholder="Enter any remarks or follow-up notes..."
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  {editingLog ? 'Update Log' : 'Submit Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
