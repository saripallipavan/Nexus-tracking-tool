# Role-Based Access Control Matrix

## Navigation Access by Role

| Feature | Admin | HR | Manager | Team Lead | Employee |
|---------|-------|-----|---------|-----------|----------|
| Dashboard | ✅ | ✅ | ✅ | ✅ | ✅ |
| Attendance | ✅ | ✅ | ✅ | ✅ | ✅ |
| Tasks | ✅ | ❌ | ✅ | ✅ | ✅ |
| Kanban Board | ❌ | ❌ | ✅ | ✅ | ✅ |
| Papers | ✅ | ❌ | ✅ | ✅ | ✅ |
| Authors | ✅ | ❌ | ✅ | ✅ | ✅ |
| Clients | ✅ | ❌ | ✅ | ❌ | ❌ |
| Employees | ✅ | ✅ | ✅ | ❌ | ❌ |
| Onboarding | ✅ | ✅ | ❌ | ❌ | ❌ |
| Reports/Analytics | ✅ | ✅ | ✅ | ❌ | ❌ |
| Calendar View | ✅ | ✅ | ✅ | ✅ | ✅ |
| Audit Log | ✅ | ✅ | ❌ | ❌ | ❌ |
| Settings | ✅ | ❌ | ❌ | ❌ | ❌ |

## Role Descriptions and Access Levels

### 👑 Admin (13 features - Full Access)
**Purpose:** System administrators with complete control

**Access:**
- ✅ Dashboard - Overview of all system activity
- ✅ Attendance - Monitor all employee attendance
- ✅ Tasks - View and manage all tasks
- ✅ Papers - Access all research papers
- ✅ Authors - Manage author database
- ✅ Clients - Full client management
- ✅ Employees - Complete employee management
- ✅ Onboarding - Manage onboarding workflows
- ✅ Reports/Analytics - System-wide analytics
- ✅ Calendar View - View all events
- ✅ Audit Log - Complete security audit trail
- ✅ Settings - System configuration

**Unique Features:**
- Settings (Admin only)
- Full client management
- Complete system oversight

---

### 👥 HR (9 features - People Management)
**Purpose:** Human resources and employee lifecycle management

**Access:**
- ✅ Dashboard - HR metrics and overview
- ✅ Attendance - Track employee attendance
- ✅ Employees - Employee data management
- ✅ Onboarding - New hire workflows
- ✅ Reports/Analytics - HR analytics and metrics
- ✅ Calendar View - Employee schedules
- ✅ Audit Log - Security and compliance tracking

**Does NOT Have:**
- ❌ Tasks - Not involved in task management
- ❌ Kanban Board - Not for HR workflow
- ❌ Papers - Not involved in research
- ❌ Authors - Not managing authors
- ❌ Clients - Not client-facing
- ❌ Settings - No system configuration

**Unique Features:**
- Onboarding (shared only with Admin)
- Audit Log access for compliance

---

### 📊 Manager (10 features - Strategic Oversight)
**Purpose:** Department managers with strategic oversight

**Access:**
- ✅ Dashboard - Team and project overview
- ✅ Attendance - Team attendance monitoring
- ✅ Tasks - Task assignment and tracking
- ✅ Kanban Board - Visual workflow management
- ✅ Papers - Research paper oversight
- ✅ Authors - Author approvals
- ✅ Clients - Client relationship management
- ✅ Employees - Team member management
- ✅ Reports/Analytics - Performance metrics
- ✅ Calendar View - Team scheduling

**Does NOT Have:**
- ❌ Onboarding - Handled by HR/Admin
- ❌ Audit Log - Security restricted
- ❌ Settings - System configuration

**Unique Features:**
- Client management (shared with Admin)
- Full reports access

---

### 🎯 Team Lead (7 features - Operational Management)
**Purpose:** Team leaders managing day-to-day operations

**Access:**
- ✅ Dashboard - Team performance overview
- ✅ Attendance - Team attendance
- ✅ Tasks - Task creation and assignment
- ✅ Kanban Board - Team workflow visualization
- ✅ Papers - Paper creation and updates
- ✅ Authors - Author submissions
- ✅ Calendar View - Team deadlines

**Does NOT Have:**
- ❌ Clients - No client access
- ❌ Employees - No HR functions
- ❌ Onboarding - No hiring functions
- ❌ Reports/Analytics - No analytics access
- ❌ Audit Log - Security restricted
- ❌ Settings - System configuration

**Unique Features:**
- Focused on operational execution
- Task and workflow management

---

### 👤 Employee (7 features - Self-Service)
**Purpose:** Individual contributors managing their own work

**Access:**
- ✅ Dashboard - Personal work overview
- ✅ Attendance - Clock in/out
- ✅ Tasks - View and update assigned tasks
- ✅ Kanban Board - Personal workflow view
- ✅ Papers - Create and manage own papers
- ✅ Authors - Submit author requests
- ✅ Calendar View - Personal schedule and deadlines

**Does NOT Have:**
- ❌ Clients - No client access
- ❌ Employees - No team management
- ❌ Onboarding - No hiring access
- ❌ Reports/Analytics - No analytics access
- ❌ Audit Log - Security restricted
- ❌ Settings - System configuration

**Unique Features:**
- Self-service focused
- Limited to personal work items

---

## Feature Count by Role

| Role | Total Features | Unique/Privileged | Shared with All |
|------|----------------|-------------------|-----------------|
| **Admin** | 13 | Settings (1 unique) | 2 |
| **HR** | 9 | Onboarding + Audit Log | 2 |
| **Manager** | 10 | Clients + Reports | 2 |
| **Team Lead** | 7 | Task Creation | 2 |
| **Employee** | 7 | None | 2 |

**Shared with All Roles (2):**
- Dashboard
- Attendance
- Calendar View

---

## Permission Hierarchy

```
Admin (13 features)
├─ Full System Access
├─ Settings ← ADMIN ONLY
└─ Complete Oversight

HR (9 features)
├─ People Management
├─ Onboarding ← ADMIN + HR
├─ Audit Log ← ADMIN + HR
└─ Compliance

Manager (10 features)
├─ Strategic Leadership
├─ Clients ← ADMIN + MANAGER
├─ Reports ← ADMIN + HR + MANAGER
└─ Team Oversight

Team Lead (7 features)
├─ Operational Execution
├─ Task Management
└─ Team Coordination

Employee (7 features)
├─ Self-Service
├─ Personal Productivity
└─ Individual Contributions
```

---

## Role Differentiation Summary

### What Makes Each Role Unique?

**Admin:**
- ONLY role with Settings access
- Complete system control
- All 13 features available

**HR:**
- ONLY non-admin with Audit Log access
- Onboarding management
- No project/task involvement

**Manager:**
- Client relationship management
- Strategic analytics
- Team employee management

**Team Lead:**
- Task creation and assignment
- NO analytics or reporting
- NO employee management
- Operational focus

**Employee:**
- NO management capabilities
- NO client access
- Self-service only
- Personal work items

---

## Database-Level Permissions (RLS Policies)

In addition to UI navigation restrictions, the database has Row Level Security (RLS) policies that enforce:

- **Employees can only:**
  - View their own attendance records
  - View tasks assigned to them
  - View/update their own papers
  - Submit authors for approval

- **Team Leads can:**
  - All Employee permissions
  - Create tasks and assign to team
  - View team member tasks

- **Managers can:**
  - All Team Lead permissions
  - Approve authors
  - Access client information
  - View team analytics

- **HR can:**
  - Manage all employee records
  - Approve attendance exceptions
  - Access onboarding workflows
  - View compliance data

- **Admin can:**
  - Full access to all data
  - Modify system settings
  - View complete audit logs

---

## Testing Role Access

To verify role-based access is working correctly:

1. Log in as each role type
2. Verify the correct menu items appear
3. Try to access restricted routes (should be blocked)
4. Verify database queries return only authorized data
5. Check that UI elements show/hide based on permissions

