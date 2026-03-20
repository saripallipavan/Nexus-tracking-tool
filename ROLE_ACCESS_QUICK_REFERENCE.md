# Role Access - Quick Reference Card

## Navigation Menu by Role

### 🔴 Admin (15 Features - Full Access)
```
✅ Dashboard                ✅ My Attendance           ✅ Settings
✅ Audit Log               ✅ Employees               ✅ Onboarding
✅ Team Reviews            ✅ Leave Approvals         ✅ Attendance Reports
✅ Tasks                   ✅ Kanban                  ✅ Papers
✅ Authors                 ✅ Clients                 ✅ Reports
✅ Calendar View
```

### 🟠 HR (11 Features - People Focus)
```
✅ Dashboard                ✅ My Attendance           ✅ Audit Log
✅ Employees               ✅ Onboarding              ✅ Team Reviews
✅ Leave Approvals         ✅ Attendance Reports      ✅ Reports
✅ Calendar View

❌ NO: Tasks, Kanban, Papers, Authors, Clients, Settings
```

### 🟡 Manager (12 Features - Team + Projects)
```
✅ Dashboard                ✅ My Attendance           ✅ Employees (team)
✅ Team Reviews (team)     ✅ Leave Approvals (team)  ✅ Tasks
✅ Kanban                  ✅ Papers                  ✅ Authors
✅ Clients                 ✅ Reports (team)          ✅ Calendar View

❌ NO: Settings, Audit Log, Onboarding, Attendance Reports
```

### 🟢 Team Lead (9 Features - Work Coordination)
```
✅ Dashboard                ✅ My Attendance           ✅ Tasks
✅ Kanban                  ✅ Papers                  ✅ Authors
✅ Calendar View           ✅ My Leave                ✅ My Reviews

❌ NO: All Management Features, Employees, Clients, Reports
```

### 🔵 Employee (9 Features - Self Service)
```
✅ Dashboard                ✅ My Attendance           ✅ Tasks (assigned)
✅ Kanban (personal)       ✅ Papers (own)            ✅ Authors
✅ Calendar View           ✅ My Leave                ✅ My Reviews

❌ NO: All Management Features
```

---

## Data Visibility by Role

### What Each Role Can See:

| Data Type | Admin | HR | Manager | Team Lead | Employee |
|-----------|:-----:|:--:|:-------:|:---------:|:--------:|
| **All Employees** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Team Employees** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **All Attendance** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Team Attendance** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Own Attendance** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **All Leave** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Team Leave** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Own Leave** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **All Reviews** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Team Reviews** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Own Reviews** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **All Tasks** | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Team Tasks** | ✅ | ❌ | ✅ | ✅* | ❌ |
| **Assigned Tasks** | ✅ | ❌ | ✅ | ✅ | ✅ |
| **All Papers** | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Own Papers** | ✅ | ❌ | ✅ | ✅ | ✅ |
| **All Clients** | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Payment Info** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Audit Logs** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **System Settings** | ✅ | ❌ | ❌ | ❌ | ❌ |

*\* Team Leads see tasks they created or are assigned to*

---

## Action Permissions

### Tasks

| Action | Admin | HR | Manager | Team Lead | Employee |
|--------|:-----:|:--:|:-------:|:---------:|:--------:|
| View | ✅ | ❌ | ✅ | ✅ | ✅ |
| Create | ✅ | ❌ | ✅ | ✅ | ❌ |
| Edit | ✅ | ❌ | ✅ | ✅ | ❌ |
| Delete | ✅ | ❌ | ✅ | ❌ | ❌ |
| Approve | ✅ | ❌ | ✅ | ❌ | ❌ |

### Papers

| Action | Admin | HR | Manager | Team Lead | Employee |
|--------|:-----:|:--:|:-------:|:---------:|:--------:|
| View | ✅ | ❌ | ✅ | ✅ | ✅ |
| Create | ✅ | ❌ | ✅ | ✅ | ✅ |
| Edit | ✅ | ❌ | ✅ | ✅ | ✅ |
| Approve | ✅ | ❌ | ✅ | ❌ | ❌ |
| Delete | ✅ | ❌ | ✅ | ❌ | ❌ |

### Employees

| Action | Admin | HR | Manager | Team Lead | Employee |
|--------|:-----:|:--:|:-------:|:---------:|:--------:|
| View All | ✅ | ✅ | ❌ | ❌ | ❌ |
| View Team | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create | ✅ | ✅ | ❌ | ❌ | ❌ |
| Edit | ✅ | ✅ | ❌ | ❌ | ❌ |
| Delete | ✅ | ❌ | ❌ | ❌ | ❌ |

### Leave & Reviews

| Action | Admin | HR | Manager | Team Lead | Employee |
|--------|:-----:|:--:|:-------:|:---------:|:--------:|
| Submit Own | ✅ | ✅ | ✅ | ✅ | ✅ |
| Approve Team | ✅ | ✅ | ✅ | ❌ | ❌ |
| Approve All | ✅ | ✅ | ❌ | ❌ | ❌ |
| View Own | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Team | ✅ | ✅ | ✅ | ❌ | ❌ |
| View All | ✅ | ✅ | ❌ | ❌ | ❌ |

---

## Common Questions

### Q: Can Employees see other employees' attendance?
**A:** ❌ No. Employees can only see their own attendance.

### Q: Can Team Leads approve leave requests?
**A:** ❌ No. Only Manager, HR, and Admin can approve leave.

### Q: Can Managers see all employees?
**A:** ❌ No. Managers can only see their team (same department).

### Q: Can HR create tasks?
**A:** ❌ No. HR focuses on people management, not project tasks.

### Q: Can Team Leads delete tasks?
**A:** ❌ No. Only Admin and Manager can delete tasks.

### Q: Can Employees create papers?
**A:** ✅ Yes. All roles can create and submit papers.

### Q: Who can see payment information?
**A:** Only Admin and HR can view payment details.

### Q: Who can access audit logs?
**A:** Only Admin and HR can view audit logs.

### Q: Who can change system settings?
**A:** Only Admin can access settings.

### Q: Can Managers approve papers?
**A:** ✅ Yes. Managers can approve papers for their projects.

---

## Role Hierarchy

```
Admin (Highest)
  ├─ Full system access
  ├─ All features
  └─ All data

HR
  ├─ All employee data
  ├─ People management only
  └─ No project features

Manager
  ├─ Team data only
  ├─ Project management
  └─ Team oversight

Team Lead
  ├─ Assigned/created tasks
  ├─ Work coordination
  └─ Self-service only

Employee (Most Restricted)
  ├─ Own data only
  ├─ Assigned work
  └─ Self-service only
```

---

## Data Access Scopes

### 🌍 ALL (Full Access)
- **Roles**: Admin, HR
- **Sees**: Everything in the system
- **Example**: Admin sees all employees across all departments

### 👥 TEAM (Department Access)
- **Roles**: Manager
- **Sees**: Only their department/team
- **Example**: Manager sees only employees in their department

### 👤 OWN (Personal Access)
- **Roles**: Team Lead, Employee
- **Sees**: Only their own records
- **Example**: Employee sees only their own attendance

---

## Testing Checklist

When testing roles, verify:

### ✅ Menu Items
- [ ] User sees only authorized menu items
- [ ] No unauthorized items visible

### ✅ Data Visibility
- [ ] User sees only authorized data
- [ ] Correct filtering (all/team/own)

### ✅ Actions
- [ ] Action buttons show/hide correctly
- [ ] User can't perform unauthorized actions

### ✅ Privacy
- [ ] Can't see others' personal data
- [ ] Can't access other teams' data (if Manager)

---

## Quick Decision Tree

**Need to check if user can do something?**

1. Check menu visibility:
   ```typescript
   shouldShowFeature(role, 'feature')
   ```

2. Check action permission:
   ```typescript
   RBAC.canAccess(role, 'resource', 'action')
   ```

3. Get data scope:
   ```typescript
   const scope = getDataScope(role)
   // Returns: 'all', 'team', or 'own'
   ```

4. Filter query based on scope:
   ```typescript
   if (scope === 'own') {
     query = query.eq('employee_id', userId)
   } else if (scope === 'team') {
     query = query.in('employee_id', teamIds)
   }
   // No filter for 'all'
   ```

---

**Last Updated**: After RBAC Implementation
**Status**: ✅ Production Ready
**Build**: ✅ Passing
