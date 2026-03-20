export type Role = 'Admin' | 'HR' | 'Manager' | 'Team Lead' | 'Employee' | 'Intern';
export type Action = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'manage';

interface PermissionRule {
  [action: string]: Role[];
}

interface Permissions {
  [resource: string]: PermissionRule;
}

const permissions: Permissions = {
  tasks: {
    view: ['Admin', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    create: ['Admin', 'Manager', 'Team Lead'],
    edit: ['Admin', 'Manager', 'Team Lead'],
    delete: ['Admin', 'Manager'],
    approve: ['Admin', 'Manager'],
    manage: ['Admin', 'Manager']
  },
  papers: {
    view: ['Admin', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    create: ['Admin', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    edit: ['Admin', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    approve: ['Admin', 'Manager'],
    delete: ['Admin', 'Manager'],
    manage: ['Admin', 'Manager']
  },
  authors: {
    view: ['Admin', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    create: ['Admin', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    edit: ['Admin', 'Manager'],
    approve: ['Admin', 'Manager'],
    delete: ['Admin'],
    manage: ['Admin', 'Manager']
  },
  employees: {
    view: ['Admin', 'HR', 'Manager'],
    viewAll: ['Admin', 'HR'],
    viewTeam: ['Manager'],
    create: ['Admin', 'HR', 'Manager'],
    edit: ['Admin', 'HR', 'Manager'],
    delete: ['Admin'],
    manage: ['Admin', 'HR']
  },
  clients: {
    view: ['Admin', 'Manager'],
    create: ['Admin', 'Manager'],
    edit: ['Admin', 'Manager'],
    delete: ['Admin'],
    manage: ['Admin', 'Manager']
  },
  attendance: {
    viewOwn: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    viewTeam: ['Admin', 'HR', 'Manager'],
    viewAll: ['Admin', 'HR'],
    create: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    edit: ['Admin', 'HR'],
    manage: ['Admin', 'HR']
  },
  leave: {
    viewOwn: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    viewTeam: ['Manager'],
    viewAll: ['Admin', 'HR'],
    create: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    approve: ['Admin', 'HR', 'Manager'],
    manage: ['Admin', 'HR']
  },
  performanceReviews: {
    viewOwn: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    viewTeam: ['Manager'],
    viewAll: ['Admin', 'HR'],
    create: ['Admin', 'HR', 'Manager'],
    edit: ['Admin', 'HR', 'Manager'],
    delete: ['Admin', 'HR'],
    manage: ['Admin', 'HR']
  },
  reports: {
    view: ['Admin', 'HR', 'Manager'],
    viewAll: ['Admin', 'HR'],
    viewTeam: ['Manager'],
    create: ['Admin', 'HR'],
    manage: ['Admin', 'HR']
  },
  onboarding: {
    view: ['Admin', 'HR', 'Manager'],
    create: ['Admin', 'HR', 'Manager'],
    edit: ['Admin', 'HR', 'Manager'],
    manage: ['Admin', 'HR', 'Manager']
  },
  auditLog: {
    view: ['Admin', 'HR'],
    manage: ['Admin']
  },
  settings: {
    view: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    edit: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    manage: ['Admin']
  },
  notifications: {
    viewOwn: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    viewAll: ['Admin'],
    manage: ['Admin']
  }
};

export const RBAC = {
  hasRole(userRole: Role | undefined, allowedRoles: Role[]): boolean {
    if (!userRole) return false;
    return allowedRoles.includes(userRole);
  },

  canAccess(userRole: Role | undefined, resource: string, action: string): boolean {
    if (!userRole) return false;

    const resourcePermissions = permissions[resource];
    if (!resourcePermissions) return false;

    const allowedRoles = resourcePermissions[action];
    if (!allowedRoles) return false;

    return allowedRoles.includes(userRole);
  },

  canAccessOwnData(userRole: Role | undefined, userId: string, resourceOwnerId: string): boolean {
    if (!userRole || !userId) return false;

    if (['Admin'].includes(userRole)) return true;

    return userId === resourceOwnerId;
  },

  canAccessTeamData(userRole: Role | undefined, userDepartment: string, resourceDepartment: string): boolean {
    if (!userRole || !userDepartment) return false;

    if (['Admin', 'HR'].includes(userRole)) return true;

    if (userRole === 'Manager') {
      return userDepartment === resourceDepartment;
    }

    return false;
  },

  canPerformAction(userRole: Role | undefined, action: Action, resource: string): boolean {
    return this.canAccess(userRole, resource, action);
  },

  isAdmin(userRole: Role | undefined): boolean {
    return userRole === 'Admin';
  },

  isHR(userRole: Role | undefined): boolean {
    return userRole === 'HR';
  },

  isManager(userRole: Role | undefined): boolean {
    return userRole === 'Manager';
  },

  isTeamLead(userRole: Role | undefined): boolean {
    return userRole === 'Team Lead';
  },

  isEmployee(userRole: Role | undefined): boolean {
    return userRole === 'Employee' || userRole === 'Intern';
  },

  hasManagementRole(userRole: Role | undefined): boolean {
    if (!userRole) return false;
    return ['Admin', 'HR', 'Manager'].includes(userRole);
  },

  canManageTeam(userRole: Role | undefined): boolean {
    if (!userRole) return false;
    return ['Admin', 'HR', 'Manager', 'Team Lead'].includes(userRole);
  }
};

export function getDataScope(role: Role | undefined): 'all' | 'team' | 'own' {
  if (!role) return 'own';

  if (['Admin', 'HR'].includes(role)) return 'all';
  if (['Manager', 'Team Lead'].includes(role)) return 'team';

  return 'own';
}

export function shouldShowFeature(userRole: Role | undefined, feature: string): boolean {
  if (!userRole) return false;

  const featureAccess: { [key: string]: Role[] } = {
    dashboard: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    myAttendance: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    tasks: ['Admin', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    kanban: ['Manager', 'Team Lead', 'Employee', 'Intern'],
    papers: ['Admin', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    authors: ['Admin', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    clients: ['Admin', 'Manager'],
    employees: ['Admin', 'HR', 'Manager'],
    onboarding: ['Admin', 'HR'],
    teamReviews: ['Admin', 'HR', 'Manager'],
    myReviews: ['Team Lead', 'Employee', 'Intern'],
    leaveApprovals: ['Admin', 'HR', 'Manager'],
    myLeave: ['Team Lead', 'Employee', 'Intern'],
    reports: ['Admin', 'HR', 'Manager'],
    attendanceReports: ['Admin', 'HR'],
    calendarview: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    auditlog: ['Admin', 'HR'],
    settings: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    dailyworklog: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern'],
    paymentdetails: ['Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern']
  };

  const allowedRoles = featureAccess[feature];
  return allowedRoles ? allowedRoles.includes(userRole) : false;
}
