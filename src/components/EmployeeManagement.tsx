import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  Users,
  Plus,
  Search,
  Mail,
  Phone,
  Building,
  UserCheck,
  Award,
  TrendingUp,
  Clock,
  Network,
  List
} from 'lucide-react';
import { EmployeeDetailModal } from './modals/EmployeeDetailModal';
import { AddEmployeeModal } from './modals/AddEmployeeModal';
import { OrgChart } from './OrgChart';

interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  department: string | null;
  role: 'Admin' | 'HR' | 'Manager' | 'Team Lead' | 'Employee';
  manager_id: string | null;
  skills: string[];
  status: 'active' | 'probation' | 'exited';
  created_at: string;
  updated_at: string;
  manager?: { name: string };
}

interface EmployeeStats {
  totalTasks: number;
  completedTasks: number;
  totalPapers: number;
  attendanceRate: number;
}

export function EmployeeManagement() {
  const { employee: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'list' | 'org'>('list');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [employeeStats, setEmployeeStats] = useState<Record<string, EmployeeStats>>({});

  const canCreateUsers = currentUser?.role === 'HR' || currentUser?.role === 'Manager' || currentUser?.role === 'Admin';

  useEffect(() => {
    if (currentUser) {
      loadEmployees();
    }
  }, [currentUser]);

  useEffect(() => {
    filterEmployeeList();
  }, [searchTerm, filterRole, filterStatus, employees]);

  const loadEmployees = async () => {
    if (!currentUser) return;

    try {
      const { data, error } = await supabase
        .from('employees')
        .select(`
          *,
          manager:manager_id(name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      let employeeList = (data as Employee[]) || [];

      // Filter out self for Admin and Manager
      if (currentUser.role === 'Admin' || currentUser.role === 'Manager') {
        employeeList = employeeList.filter(emp => emp.id !== currentUser.id);
      }

      // Filter out Admin and Manager roles for HR viewers
      if (currentUser.role === 'HR') {
        employeeList = employeeList.filter(emp => emp.role !== 'Admin' && emp.role !== 'Manager');
      }

      setEmployees(employeeList);

      loadEmployeeStatsOptimized(employeeList);
    } catch (error) {
      console.error('Error loading employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployeeStatsOptimized = async (employeeList: Employee[]) => {
    if (employeeList.length === 0) return;

    const stats: Record<string, EmployeeStats> = {};
    const employeeIds = employeeList.map(emp => emp.id);

    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const [allTasks, allPapers, allAttendance] = await Promise.all([
        supabase
          .from('tasks')
          .select('assigned_to, status')
          .in('assigned_to', employeeIds),
        supabase
          .from('papers')
          .select('created_by')
          .in('created_by', employeeIds),
        supabase
          .from('attendance')
          .select('employee_id, status')
          .in('employee_id', employeeIds)
          .eq('status', 'present')
          .gte('date', thirtyDaysAgo),
      ]);

      employeeList.forEach(emp => {
        const empTasks = allTasks.data?.filter(t => t.assigned_to === emp.id) || [];
        const empPapers = allPapers.data?.filter(p => p.created_by === emp.id) || [];
        const empAttendance = allAttendance.data?.filter(a => a.employee_id === emp.id) || [];

        stats[emp.id] = {
          totalTasks: empTasks.length,
          completedTasks: empTasks.filter(t => t.status === 'done').length,
          totalPapers: empPapers.length,
          attendanceRate: Math.min(100, (empAttendance.length / 22) * 100),
        };
      });

      setEmployeeStats(stats);
    } catch (error) {
      console.error('Error loading employee stats:', error);
      employeeList.forEach(emp => {
        stats[emp.id] = {
          totalTasks: 0,
          completedTasks: 0,
          totalPapers: 0,
          attendanceRate: 0,
        };
      });
      setEmployeeStats(stats);
    }
  };

  const filterEmployeeList = () => {
    let filtered = [...employees];

    if (searchTerm) {
      filtered = filtered.filter(
        (emp) =>
          emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          emp.department?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterRole !== 'all') {
      filtered = filtered.filter((emp) => emp.role === filterRole);
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter((emp) => emp.status === filterStatus);
    }

    setFilteredEmployees(filtered);
  };

  const handleViewEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    setShowModal(true);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'Admin':
        return 'bg-red-100 text-red-700';
      case 'HR':
        return 'bg-purple-100 text-purple-700';
      case 'Manager':
        return 'bg-blue-100 text-blue-700';
      case 'Team Lead':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-700';
      case 'probation':
        return 'bg-yellow-100 text-yellow-700';
      case 'exited':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-600">Loading employees...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Employee Management</h2>
          <p className="text-slate-600 dark:text-slate-300 mt-1">
            Manage all employees, view details, and track performance
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
            <button
              onClick={() => setActiveTab('list')}
              className={`p-2 rounded-md transition-all ${activeTab === 'list'
                ? 'bg-white dark:bg-slate-600 shadow-sm text-blue-600 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              title="List View"
            >
              <List className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('org')}
              className={`p-2 rounded-md transition-all ${activeTab === 'org'
                ? 'bg-white dark:bg-slate-600 shadow-sm text-blue-600 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              title="Org Chart"
            >
              <Network className="w-5 h-5" />
            </button>
          </div>

          {canCreateUsers && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Employee
            </button>
          )}
          <div className="text-right hidden sm:block">
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{employees.length}</div>
            <div className="text-xs text-slate-600 dark:text-slate-400">Total Employees</div>
          </div>
        </div>
      </div>

      {activeTab === 'org' ? (
        <OrgChart />
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 p-6">
          {/* ... existing list view content ... */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search employees by name, email, or department..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="HR">HR</option>
              <option value="Manager">Manager</option>
              <option value="Team Lead">Team Lead</option>
              <option value="Employee">Employee</option>
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="probation">Probation</option>
              <option value="exited">Exited</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-900">Employee</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-900">Role</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-900">Department</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-900">Manager</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-900">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-900">Performance</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.map((employee) => {
                  const stats = employeeStats[employee.id] || {
                    totalTasks: 0,
                    completedTasks: 0,
                    totalPapers: 0,
                    attendanceRate: 0,
                  };
                  const completionRate = stats.totalTasks > 0
                    ? (stats.completedTasks / stats.totalTasks) * 100
                    : 0;

                  return (
                    <tr key={employee.id} className="hover:bg-slate-50">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <Users className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <div className="font-medium text-slate-900">{employee.name}</div>
                            <div className="text-sm text-slate-500 flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {employee.email}
                            </div>
                            {employee.phone && (
                              <div className="text-sm text-slate-500 flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {employee.phone}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getRoleBadgeColor(
                            employee.role
                          )}`}
                        >
                          <UserCheck className="h-3 w-3" />
                          {employee.role}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1 text-sm text-slate-600">
                          <Building className="h-4 w-4" />
                          {employee.department || 'N/A'}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-sm text-slate-600">
                        {employee.manager?.name || 'None'}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(
                            employee.status
                          )}`}
                        >
                          {employee.status}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <Award className="h-3 w-3" />
                            <span>{stats.totalTasks} tasks ({completionRate.toFixed(0)}% done)</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <TrendingUp className="h-3 w-3" />
                            <span>{stats.totalPapers} papers</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <Clock className="h-3 w-3" />
                            <span>{stats.attendanceRate.toFixed(0)}% attendance</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={() => handleViewEmployee(employee)}
                          className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredEmployees.length === 0 && (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">No employees found</p>
              </div>
            )}
          </div>
        </div>
      )}

      {showModal && selectedEmployee && (
        <EmployeeDetailModal
          employee={selectedEmployee}
          onClose={() => {
            setShowModal(false);
            setSelectedEmployee(null);
          }}
          onUpdate={() => {
            loadEmployees();
          }}
        />
      )}

      <AddEmployeeModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => loadEmployees()}
      />
    </div>
  );
}
