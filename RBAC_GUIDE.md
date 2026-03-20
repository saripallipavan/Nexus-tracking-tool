# Role-Based Access Control (RBAC) Implementation Guide

## Overview

This application implements a comprehensive Role-Based Access Control (RBAC) system to prevent role overlap and ensure proper data segregation across different user roles.

---

## Roles Hierarchy

### 1. **Admin** (Highest Access)
- Full system control
- Can access and manage all features
- Can view all data across the organization
- Can perform any action

### 2. **HR** (People Management)
- Focused on employee-related functions
- Can view all employee data
- Cannot access project management features (Tasks, Papers, Clients)
- Full access to: Onboarding, Performance Reviews, Leave Management, Attendance Reports

### 3. **Manager** (Team & Project Leadership)
- Can manage their team and projects
- View and manage team data (department-based)
- Full access to: Tasks, Papers, Clients, Team Performance, Team Leave
- Limited employee management (team only)

### 4. **Team Lead** (Operational Coordination)
- Coordinates team activities
- Can view and update tasks
- Can create and manage papers
- Self-service only for: Attendance, Leave, Performance Reviews

### 5. **Employee** (Self-Service)
- Most restricted role
- Can only view/manage their own data
- Can work on assigned tasks
- Self-service for all personal features

---

## Data Access Scopes

The system uses three data scopes:

### `all` - Full Access
- **Roles**: Admin, HR
- **Access**: Can view all records in the system
- **Usage**: Attendance reports, employee management, audit logs

### `team` - Team Access
- **Roles**: Manager
- **Access**: Can view records for their department/team
- **Usage**: Team performance reviews, team leave approvals, team attendance

### `own` - Personal Access
- **Roles**: Team Lead, Employee
- **Access**: Can only view their own records
- **Usage**: Personal attendance, own tasks, personal leave requests

---

## RBAC Functions Reference

### Core Functions

#### `RBAC.hasRole(userRole, allowedRoles)`
Check if user has one of the allowed roles.

```typescript
if (RBAC.hasRole(employee?.role, ['Admin', 'Manager'])) {
  // Show admin/manager content
}
```

#### `RBAC.canAccess(userRole, resource, action)`
Check if user can perform an action on a resource.

```typescript
if (RBAC.canAccess(employee?.role, 'tasks', 'delete')) {
  // Show delete button
}
```

#### `getDataScope(role)`
Get the data access scope for a role.

```typescript
const scope = getDataScope(employee?.role);
// Returns: 'all' | 'team' | 'own'
```

#### `shouldShowFeature(userRole, feature)`
Check if a menu item should be displayed.

```typescript
if (shouldShowFeature(employee?.role, 'auditlog')) {
  // Show audit log menu item
}
```

---

## Feature Access Matrix

### Navigation Menu Items

| Feature | Admin | HR | Manager | Team Lead | Employee |
|---------|:-----:|:--:|:-------:|:---------:|:--------:|
| Dashboard | ✅ | ✅ | ✅ | ✅ | ✅ |
| My Attendance | ✅ | ✅ | ✅ | ✅ | ✅ |
| Settings | ✅ | ❌ | ❌ | ❌ | ❌ |
| Audit Log | ✅ | ✅ | ❌ | ❌ | ❌ |
| Employees | ✅ | ✅ | ✅* | ❌ | ❌ |
| Onboarding | ✅ | ✅ | ❌ | ❌ | ❌ |
| Team Reviews | ✅ | ✅ | ✅* | ❌ | ❌ |
| Leave Approvals | ✅ | ✅ | ✅* | ❌ | ❌ |
| Attendance Reports | ✅ | ✅ | ❌ | ❌ | ❌ |
| Tasks | ✅ | ❌ | ✅ | ✅ | ✅ |
| Kanban | ❌ | ❌ | ✅ | ✅ | ✅ |
| Papers | ✅ | ❌ | ✅ | ✅ | ✅ |
| Authors | ✅ | ❌ | ✅ | ✅ | ✅ |
| Clients | ✅ | ❌ | ✅ | ❌ | ❌ |
| Reports | ✅ | ✅ | ✅* | ❌ | ❌ |
| Calendar View | ✅ | ✅ | ✅ | ✅ | ✅ |
| My Leave | ❌ | ❌ | ❌ | ✅ | ✅ |
| My Reviews | ❌ | ❌ | ❌ | ✅ | ✅ |

*\* Manager sees team-level data only*

---

## Action Permissions by Resource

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
| View Payment | ✅ | ✅ | ❌ | ❌ | ❌ |

### Employees

| Action | Admin | HR | Manager | Team Lead | Employee |
|--------|:-----:|:--:|:-------:|:---------:|:--------:|
| View All | ✅ | ✅ | ❌ | ❌ | ❌ |
| View Team | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create | ✅ | ✅ | ❌ | ❌ | ❌ |
| Edit | ✅ | ✅ | ❌ | ❌ | ❌ |
| Delete | ✅ | ❌ | ❌ | ❌ | ❌ |

### Leave Requests

| Action | Admin | HR | Manager | Team Lead | Employee |
|--------|:-----:|:--:|:-------:|:---------:|:--------:|
| View Own | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Team | ✅ | ✅ | ✅ | ❌ | ❌ |
| View All | ✅ | ✅ | ❌ | ❌ | ❌ |
| Create | ✅ | ✅ | ✅ | ✅ | ✅ |
| Approve | ✅ | ✅ | ✅ | ❌ | ❌ |

### Performance Reviews

| Action | Admin | HR | Manager | Team Lead | Employee |
|--------|:-----:|:--:|:-------:|:---------:|:--------:|
| View Own | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Team | ✅ | ✅ | ✅ | ❌ | ❌ |
| View All | ✅ | ✅ | ❌ | ❌ | ❌ |
| Create | ✅ | ✅ | ✅ | ❌ | ❌ |
| Edit | ✅ | ✅ | ✅ | ❌ | ❌ |
| Delete | ✅ | ✅ | ❌ | ❌ | ❌ |

### Attendance

| Action | Admin | HR | Manager | Team Lead | Employee |
|--------|:-----:|:--:|:-------:|:---------:|:--------:|
| View Own | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Team | ✅ | ✅ | ✅ | ❌ | ❌ |
| View All | ✅ | ✅ | ❌ | ❌ | ❌ |
| Clock In/Out | ✅ | ✅ | ✅ | ✅ | ✅ |
| Edit | ✅ | ✅ | ❌ | ❌ | ❌ |

---

## Implementation Examples

### Example 1: Data Filtering in Component

```typescript
import { RBAC, getDataScope } from '../lib/rbac';

export function LeaveManagement() {
  const { employee } = useAuth();

  const loadRequests = async () => {
    let query = supabase.from('leave_requests').select('*');

    const dataScope = getDataScope(employee?.role);

    if (dataScope === 'own') {
      // Employees and Team Leads see only their own
      query = query.eq('employee_id', employee!.id);
    } else if (dataScope === 'team') {
      // Managers see their team
      const teamIds = await getTeamMemberIds(employee!.department);
      query = query.in('employee_id', teamIds);
    }
    // Admin and HR see all (no filter)

    const { data } = await query;
    return data;
  };
}
```

### Example 2: Action-Level Permissions

```typescript
import { RBAC } from '../lib/rbac';

export function TaskManagement() {
  const { employee } = useAuth();

  const canCreateTask = RBAC.canAccess(employee?.role, 'tasks', 'create');
  const canDeleteTask = RBAC.canAccess(employee?.role, 'tasks', 'delete');
  const canApproveTask = RBAC.canAccess(employee?.role, 'tasks', 'approve');

  return (
    <div>
      {canCreateTask && (
        <button onClick={createTask}>Create Task</button>
      )}

      {canApproveTask && task.status === 'pending' && (
        <button onClick={() => approveTask(task.id)}>Approve</button>
      )}

      {canDeleteTask && (
        <button onClick={() => deleteTask(task.id)}>Delete</button>
      )}
    </div>
  );
}
```

### Example 3: Conditional Rendering

```typescript
import { shouldShowFeature } from '../lib/rbac';

export function Layout() {
  const { employee } = useAuth();

  const menuItems = [
    { name: 'Settings', show: shouldShowFeature(employee?.role, 'settings') },
    { name: 'Audit Log', show: shouldShowFeature(employee?.role, 'auditlog') },
    { name: 'My Leave', show: shouldShowFeature(employee?.role, 'myleave') },
  ];

  return (
    <nav>
      {menuItems.filter(item => item.show).map(item => (
        <MenuItem key={item.name} {...item} />
      ))}
    </nav>
  );
}
```

### Example 4: Owner vs Team vs All Access

```typescript
export function PerformanceReviews() {
  const { employee } = useAuth();

  const canViewReview = (review: Review) => {
    // Check ownership
    if (RBAC.canAccessOwnData(employee?.role, employee!.id, review.employee_id)) {
      return true;
    }

    // Check team access
    if (RBAC.canAccessTeamData(employee?.role, employee!.department, review.employee.department)) {
      return true;
    }

    // Admin/HR can view all
    return RBAC.hasRole(employee?.role, ['Admin', 'HR']);
  };

  return (
    <div>
      {reviews.filter(canViewReview).map(review => (
        <ReviewCard key={review.id} review={review} />
      ))}
    </div>
  );
}
```

---

## Best Practices

### 1. Always Check Permissions at Multiple Levels

```typescript
// ❌ Bad - Only UI check
{employee?.role === 'Admin' && <DeleteButton />}

// ✅ Good - Use RBAC helper
{RBAC.canAccess(employee?.role, 'papers', 'delete') && <DeleteButton />}

// ✅ Best - UI + Database RLS policies
```

### 2. Filter Data at Query Level

```typescript
// ❌ Bad - Fetch all then filter in JS
const allRecords = await fetchAll();
const filtered = allRecords.filter(r => r.employee_id === employee.id);

// ✅ Good - Filter at database level
const query = supabase.from('table')
  .select('*')
  .eq('employee_id', employee.id);
```

### 3. Use Scoped Queries

```typescript
// ✅ Good pattern
const dataScope = getDataScope(employee?.role);

if (dataScope === 'own') {
  query = query.eq('employee_id', employee!.id);
} else if (dataScope === 'team') {
  query = query.in('employee_id', teamIds);
}
// else: no filter for 'all' scope
```

### 4. Separate Self-Service from Management Views

```typescript
// ✅ Create distinct views
if (['Admin', 'HR', 'Manager'].includes(employee?.role)) {
  return <LeaveApprovalView />; // Shows all/team requests
} else {
  return <MyLeaveView />; // Shows only own requests
}
```

### 5. Document Permission Changes

```typescript
// Add comments when changing permissions
// Updated: 2024-01-01 - Team Leads can now create tasks
const canCreate = RBAC.canAccess(employee?.role, 'tasks', 'create');
```

---

## Testing Role Permissions

### Test Checklist

For each role, verify:

- [ ] Can only see authorized menu items
- [ ] Can only view authorized data
- [ ] Cannot perform unauthorized actions
- [ ] Data is filtered correctly (own/team/all)
- [ ] Action buttons show/hide based on permissions
- [ ] Database RLS blocks unauthorized queries
- [ ] No data leakage between roles
- [ ] Self-service features work for all roles

### Test Scenarios

#### Scenario 1: Employee Views Attendance
- **Expected**: Sees only their own attendance records
- **Test**: Login as Employee, navigate to My Attendance
- **Verify**: No other employees' records visible

#### Scenario 2: Manager Views Leave Requests
- **Expected**: Sees only their team's leave requests
- **Test**: Login as Manager, navigate to Leave Approvals
- **Verify**: Only team members from same department visible

#### Scenario 3: HR Views Performance Reviews
- **Expected**: Sees all employees' reviews
- **Test**: Login as HR, navigate to Team Reviews
- **Verify**: All employees across all departments visible

#### Scenario 4: Team Lead Creates Task
- **Expected**: Can create tasks but not delete
- **Test**: Login as Team Lead, navigate to Tasks
- **Verify**: "Create" button visible, "Delete" button hidden

---

## Troubleshooting

### Issue: User sees unauthorized data

**Solution**: Check data filtering in component
```typescript
// Ensure query is filtered by scope
const dataScope = getDataScope(employee?.role);
if (dataScope !== 'all') {
  // Apply filters
}
```

### Issue: Action buttons not showing

**Solution**: Verify permission check
```typescript
// Use RBAC helper instead of hardcoded role check
const canDelete = RBAC.canAccess(employee?.role, 'resource', 'delete');
```

### Issue: Menu items overlap between roles

**Solution**: Use shouldShowFeature
```typescript
// Use centralized feature visibility
if (shouldShowFeature(employee?.role, 'feature')) {
  // Show menu item
}
```

---

## Security Notes

1. **Never trust UI-only permissions** - Always enforce at database level with RLS
2. **Filter queries, don't fetch-then-filter** - Performance and security
3. **Use getDataScope consistently** - Maintains uniform behavior
4. **Test with actual users** - Role simulation can miss edge cases
5. **Audit permission changes** - Log when permissions are modified
6. **Keep RBAC centralized** - All permissions in `/src/lib/rbac.ts`

---

## Summary

The RBAC system ensures:
- ✅ Clear role separation
- ✅ No data leakage between roles
- ✅ Consistent permission checks
- ✅ Easy to maintain and extend
- ✅ Self-documenting code
- ✅ Database-level enforcement

All roles now have distinct access patterns with no overlap, ensuring data privacy and proper authorization throughout the application.
