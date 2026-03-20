# Nexus - Comprehensive Role-Based Permissions

## Role Hierarchy & Access Control

### Role Levels (Lowest to Highest)
1. **Employee** - Base level access
2. **Team Lead** - Team management capabilities
3. **Manager** - Department-wide management
4. **HR** - Human resources functions
5. **Admin** - Full system access

---

## Complete Permission Matrix

### 📋 Attendance Management

| Action | Employee | Team Lead | Manager | HR | Admin |
|--------|----------|-----------|---------|-----|-------|
| Clock In/Out (Own) | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Own Attendance | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Team Attendance | ❌ | ✅ | ✅ | ✅ | ✅ |
| View All Attendance | ❌ | ❌ | ✅ | ✅ | ✅ |
| Approve Attendance | ❌ | ❌ | ✅ | ✅ | ✅ |

**Implementation:**
- Row Level Security on `attendance` table
- Policy: "Attendance visibility by role"
- Team Leads+ can see all attendance records

---

### 👥 Author Management

| Action | Employee | Team Lead | Manager | HR | Admin |
|--------|----------|-----------|---------|-----|-------|
| Add Author | ✅ | ✅ | ✅ | ✅ | ✅ |
| View All Authors | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Pending Authors | ✅ | ✅ | ✅ | ✅ | ✅ |
| Approve Author | ❌ | ✅ | ✅ | ✅ | ✅ |
| Auto-Approve on Create | ❌ | ✅ | ✅ | ✅ | ✅ |
| Update Author Info | ❌ | ✅ | ✅ | ✅ | ✅ |

**Implementation:**
- Team Leads+ can approve authors
- Authors created by Team Lead+ are auto-approved
- Employee-created authors require approval

**Approval Workflow:**
1. Employee creates author → Status: Pending
2. Team Lead+ reviews → Status: Approved
3. Approved authors can be assigned to papers

---

### 📄 Paper Management

| Action | Employee | Team Lead | Manager | HR | Admin |
|--------|----------|-----------|---------|-----|-------|
| Create Paper | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Own Papers | ✅ | ✅ | ✅ | ✅ | ✅ |
| View All Papers | ❌ | ❌ | ✅ | ❌ | ✅ |
| Update Own Paper | ✅ | ✅ | ✅ | ✅ | ✅ |
| Update Any Paper | ❌ | ❌ | ✅ | ❌ | ✅ |
| Change Paper Status | ✅ | ✅ | ✅ | ✅ | ✅ |
| Assign Corresponding Author | ✅ | ✅ | ✅ | ✅ | ✅ |

**Implementation:**
- Policy: "Paper update by role"
- Creators can update their own papers
- Managers/Admins can update any paper
- Team Leads can update papers they created

---

### ✅ Task Management (Enhanced)

| Action | Employee | Team Lead | Manager | HR | Admin |
|--------|----------|-----------|---------|-----|-------|
| View Assigned Tasks | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Created Tasks | ❌ | ✅ | ✅ | ❌ | ✅ |
| View Team Tasks | ❌ | ✅ | ✅ | ❌ | ✅ |
| View All Tasks | ❌ | ❌ | ✅ | ❌ | ✅ |
| Create Task | ❌ | ✅ | ✅ | ❌ | ✅ |
| Update Task Status (Assigned) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Update Any Task | ❌ | ✅* | ✅ | ❌ | ✅ |
| **Approve Task** | ❌ | ✅* | ✅ | ❌ | ✅ |
| Delete Task | ❌ | ❌ | ✅ | ❌ | ✅ |

\* Team Leads can only approve/update tasks they assigned

**Task Approval Workflow:**
1. Task created by Team Lead/Manager
2. Employee completes work → Sets status to "Under Review"
3. Team Lead (who assigned) OR Manager/Admin can approve
4. Upon approval: `approved_by` and `approved_at` fields are set
5. Visual indicator shows task is approved

**Implementation:**
```typescript
// Team Lead can approve tasks they assigned
if (employee.role === 'Team Lead' && task.assigned_by === employee.id) {
  canApprove = true;
}

// Managers and Admins can approve any task
if (employee.role === 'Manager' || employee.role === 'Admin') {
  canApprove = true;
}
```

**UI Features:**
- Approve button appears when task status is "Under Review"
- Only visible to Team Lead (who assigned) or Manager/Admin
- Green checkmark badge shows when task is approved
- Approval date displayed on task card

---

### 🎨 Status Management

| Action | Employee | Team Lead | Manager | HR | Admin |
|--------|----------|-----------|---------|-----|-------|
| View Statuses | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create Status | ❌ | ❌ | ❌ | ❌ | ✅ |
| Update Status | ❌ | ❌ | ❌ | ❌ | ✅ |
| Delete Status | ❌ | ❌ | ❌ | ❌ | ✅ |
| Reorder Statuses | ❌ | ❌ | ❌ | ❌ | ✅ |

**Implementation:**
- Only Admins can manage workflow statuses
- Statuses are used for paper workflow tracking

---

### 👤 Employee Management

| Action | Employee | Team Lead | Manager | HR | Admin |
|--------|----------|-----------|---------|-----|-------|
| View All Employees | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create Employee | ❌ | ❌ | ❌ | ✅ | ✅ |
| Update Employee | ❌ | ❌ | ❌ | ✅ | ✅ |
| Change Employee Role | ❌ | ❌ | ❌ | ✅ | ✅ |
| Onboarding | ❌ | ❌ | ❌ | ✅ | ✅ |
| Offboarding | ❌ | ❌ | ❌ | ✅ | ✅ |

**Implementation:**
- HR and Admin control employee records
- Employee creation requires matching auth user ID

---

### 🔔 Notifications

| Action | Employee | Team Lead | Manager | HR | Admin |
|--------|----------|-----------|---------|-----|-------|
| View Own Notifications | ✅ | ✅ | ✅ | ✅ | ✅ |
| Mark as Read/Unread | ✅ | ✅ | ✅ | ✅ | ✅ |
| Delete Own Notifications | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create Notifications | ✅* | ✅* | ✅* | ✅* | ✅* |

\* System-generated only

---

### 📊 Error Logs

| Action | Employee | Team Lead | Manager | HR | Admin |
|--------|----------|-----------|---------|-----|-------|
| Create Error Log | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Own Error Logs | ✅ | ✅ | ✅ | ✅ | ✅ |
| View All Error Logs | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## Database Security Implementation

### Row Level Security (RLS) Policies

#### Tasks Table
```sql
-- Policy: Task visibility by role
CREATE POLICY "Task visibility by role"
  ON tasks FOR SELECT TO authenticated
  USING (
    assigned_to = auth.uid()
    OR assigned_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Team Lead'
      AND id = tasks.assigned_by
    )
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Manager', 'Admin')
    )
  );

-- Policy: Task update permissions
CREATE POLICY "Task update permissions"
  ON tasks FOR UPDATE TO authenticated
  USING (
    assigned_to = auth.uid()
    OR assigned_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Team Lead', 'Manager', 'Admin')
    )
  );
```

#### Authors Table
```sql
-- Policy: Author update by role
CREATE POLICY "Author update by role"
  ON authors FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Team Lead', 'Manager', 'HR', 'Admin')
    )
  );
```

#### Attendance Table
```sql
-- Policy: Attendance visibility by role
CREATE POLICY "Attendance visibility by role"
  ON attendance FOR SELECT TO authenticated
  USING (
    employee_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Team Lead', 'Manager', 'HR', 'Admin')
    )
  );
```

---

## Helper Functions

### Check Role Permission
```sql
CREATE FUNCTION has_role_permission(required_roles text[])
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM employees
    WHERE id = auth.uid()
    AND role::text = ANY(required_roles)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### Usage
```sql
-- Check if user has manager or admin role
SELECT has_role_permission(ARRAY['Manager', 'Admin']);
```

---

## Frontend Permission Checks

### React Component Example
```typescript
import { useAuth } from '../contexts/AuthContext';

function TaskCard({ task }) {
  const { employee } = useAuth();

  const canApproveTask = (task: Task) => {
    if (!employee) return false;

    // Team Leads can approve tasks they assigned
    if (employee.role === 'Team Lead' && task.assigned_by === employee.id) {
      return true;
    }

    // Managers and Admins can approve any task
    if (employee.role === 'Manager' || employee.role === 'Admin') {
      return true;
    }

    return false;
  };

  return (
    <div>
      {!task.approved_by && canApproveTask(task) && (
        <button onClick={() => approveTask(task.id)}>
          Approve Task
        </button>
      )}
    </div>
  );
}
```

---

## Testing Permissions

### Test Scenarios

#### 1. Team Lead Permissions
```typescript
// As Team Lead
✅ Can create tasks
✅ Can approve tasks they assigned
✅ Can approve authors
✅ Can see tasks they assigned
✅ Can update papers they created
❌ Cannot see other Team Leads' tasks
❌ Cannot approve tasks assigned by others
```

#### 2. Manager Permissions
```typescript
// As Manager
✅ Can create tasks
✅ Can approve ANY task
✅ Can approve authors
✅ Can see ALL tasks
✅ Can update ANY paper
✅ Can approve attendance
```

#### 3. Employee Permissions
```typescript
// As Employee
✅ Can create papers
✅ Can add authors (requires approval)
✅ Can update assigned task status
✅ Can clock in/out
❌ Cannot create tasks
❌ Cannot approve authors
❌ Cannot approve tasks
❌ Cannot see others' tasks
```

---

## Security Best Practices

### 1. Always Check Auth State
```typescript
if (!employee) return null;
```

### 2. Verify Role Before Actions
```typescript
const hasPermission = ['Manager', 'Admin'].includes(employee.role);
if (!hasPermission) return;
```

### 3. Use RLS Policies
- Never rely solely on frontend checks
- Database policies enforce permissions
- Prevent unauthorized data access

### 4. Audit Trail
- Track who approved what (approved_by, approved_at)
- Log important actions in error_logs
- Maintain timestamps on all records

---

## Migration from Old System

If upgrading from a system without Team Lead approvals:

```sql
-- Grant Team Leads approval permissions
UPDATE employees
SET role = 'Team Lead'
WHERE role = 'Employee'
AND id IN (
  SELECT DISTINCT assigned_by
  FROM tasks
  WHERE assigned_by IS NOT NULL
);
```

---

## Common Permission Queries

### Find all tasks needing approval
```sql
SELECT
  t.title,
  t.status,
  e1.name as assigned_to,
  e2.name as assigned_by
FROM tasks t
JOIN employees e1 ON e1.id = t.assigned_to
JOIN employees e2 ON e2.id = t.assigned_by
WHERE t.status = 'under_review'
AND t.approved_by IS NULL
ORDER BY t.created_at;
```

### Find pending authors by role
```sql
SELECT
  a.name,
  a.email,
  a.created_at,
  COUNT(*) FILTER (WHERE e.role = 'Team Lead') as can_approve_count
FROM authors a
CROSS JOIN employees e
WHERE a.approved_by IS NULL
AND e.role IN ('Team Lead', 'Manager', 'HR', 'Admin')
GROUP BY a.id, a.name, a.email, a.created_at;
```

---

## Support & Troubleshooting

### Issue: Team Lead cannot see tasks they assigned
**Solution:** Check the RLS policy and ensure Team Lead role is properly set:
```sql
SELECT id, name, role FROM employees WHERE id = 'user-id';
```

### Issue: Cannot approve task
**Solution:** Verify:
1. Task status is "under_review"
2. User is Team Lead who assigned it OR Manager/Admin
3. Task is not already approved

### Issue: Author approval not working
**Solution:** Check if user has Team Lead+ role:
```sql
SELECT role FROM employees WHERE id = auth.uid();
```

---

## Version History

- **v1.1.0** - Added Team Lead approval for tasks
- **v1.1.0** - Added Team Lead approval for authors
- **v1.1.0** - Enhanced visibility controls for Team Leads
- **v1.0.0** - Initial role-based permissions

---

**Last Updated**: October 2025
**Maintained By**: Development Team
**Database Version**: Latest migration applied
