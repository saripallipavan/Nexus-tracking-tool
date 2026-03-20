# Nexus - Quick Reference Guide

## Role Permissions Quick Reference

| Feature | Employee | Team Lead | Manager | HR | Admin |
|---------|----------|-----------|---------|-----|-------|
| **Attendance** |
| Clock In/Out | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Own Attendance | ✅ | ✅ | ✅ | ✅ | ✅ |
| Approve Attendance | ❌ | ❌ | ✅ | ✅ | ✅ |
| **Authors** |
| Add Author | ✅ | ✅ | ✅ | ✅ | ✅ |
| Auto-Approve Author | ❌ | ❌ | ✅ | ✅ | ✅ |
| View Authors | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Papers** |
| Create Paper | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Own Papers | ✅ | ✅ | ✅ | ✅ | ✅ |
| Update Own Papers | ✅ | ✅ | ✅ | ✅ | ✅ |
| Update Any Paper | ❌ | ❌ | ✅ | ❌ | ✅ |
| **Tasks** |
| Create Task | ❌ | ✅ | ✅ | ❌ | ✅ |
| View Assigned Tasks | ✅ | ✅ | ✅ | ✅ | ✅ |
| Update Task Status | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Statuses** |
| Create Status | ❌ | ❌ | ❌ | ❌ | ✅ |
| View Statuses | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Employees** |
| View Employees | ✅ | ✅ | ✅ | ✅ | ✅ |
| Manage Employees | ❌ | ❌ | ❌ | ✅ | ✅ |
| **HR Functions** |
| Onboarding | ❌ | ❌ | ❌ | ✅ | ✅ |
| Offboarding | ❌ | ❌ | ❌ | ✅ | ✅ |
| **System** |
| View Error Logs | ❌ | ❌ | ❌ | ❌ | ✅ |
| View Notifications | ✅ | ✅ | ✅ | ✅ | ✅ |

## Common Tasks

### Creating a New User (Admin/HR)

1. **User creates account** at login page with email/password
2. **Get the auth user ID**:
   ```sql
   SELECT id, email FROM auth.users WHERE email = 'new.user@company.com';
   ```
3. **Create employee record**:
   ```sql
   INSERT INTO employees (id, name, email, role, status, department)
   VALUES (
     'uuid-from-step-2',
     'New User Name',
     'new.user@company.com',
     'Employee',
     'active',
     'Research'
   );
   ```

### Changing User Role

```sql
UPDATE employees
SET role = 'Manager'
WHERE email = 'user@company.com';
```

### Adding a New Paper Status (Admin Only)

```sql
INSERT INTO statuses (name, color, order_index)
VALUES ('In Preparation', '#8b5cf6', 0);
```

### Viewing All Pending Authors

In the UI:
- Go to "Authors" page
- Click "Pending Approval" filter
- Click "Approve Author" on any pending author (Manager/HR/Admin only)

### Assigning a Task

1. Go to "Tasks" page
2. Click "Create Task" (Team Lead/Manager/Admin only)
3. Fill in:
   - Title
   - Type (Long/Short Paper)
   - Assign to employee
   - Priority
   - Deadline (optional)
4. Submit

### Clocking In/Out

1. Go to "Attendance" page
2. Click "Clock In" when you arrive
3. Click "Clock Out" when you leave
4. View your attendance history below

## Database Quick Queries

### View All Users and Roles
```sql
SELECT name, email, role, status, department
FROM employees
ORDER BY role, name;
```

### View Today's Attendance
```sql
SELECT
  e.name,
  a.clock_in,
  a.clock_out,
  a.work_mode,
  a.status
FROM attendance a
JOIN employees e ON e.id = a.employee_id
WHERE a.date = CURRENT_DATE
ORDER BY e.name;
```

### View Pending Authors
```sql
SELECT name, email, affiliation, created_at
FROM authors
WHERE approved_by IS NULL
ORDER BY created_at DESC;
```

### View Active Tasks
```sql
SELECT
  t.title,
  t.status,
  t.priority,
  e.name as assigned_to,
  t.deadline
FROM tasks t
JOIN employees e ON e.id = t.assigned_to
WHERE t.status IN ('not_started', 'in_progress')
ORDER BY t.deadline;
```

### View Papers by Status
```sql
SELECT
  p.title,
  p.type,
  s.name as status,
  a.name as corresponding_author,
  e.name as created_by
FROM papers p
LEFT JOIN statuses s ON s.id = p.status_id
LEFT JOIN authors a ON a.id = p.corresponding_author_id
JOIN employees e ON e.id = p.created_by
ORDER BY p.created_at DESC;
```

## API Endpoints (Supabase Functions)

All API calls go through Supabase client:

```typescript
import { supabase } from './lib/supabase';

// Query example
const { data, error } = await supabase
  .from('table_name')
  .select('*')
  .eq('column', 'value');

// Insert example
const { data, error } = await supabase
  .from('table_name')
  .insert([{ column: 'value' }]);

// Update example
const { data, error } = await supabase
  .from('table_name')
  .update({ column: 'new_value' })
  .eq('id', 'uuid');

// Delete example
const { data, error } = await supabase
  .from('table_name')
  .delete()
  .eq('id', 'uuid');
```

## Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Open Search | `Ctrl/Cmd + K` (if implemented) |
| Navigation | Click menu items |
| Close Modal | `Esc` |
| Submit Form | `Enter` |

## Environment Variables

Required in `.env` file:

```env
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## Build & Deploy

### Development
```bash
npm run dev
```

### Build for Production
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

### Type Check
```bash
npm run typecheck
```

## Troubleshooting Quick Fixes

| Issue | Solution |
|-------|----------|
| Login fails | Check if user exists in auth.users |
| No employee data | Create employee record with auth user ID |
| Can't create task | Check role (needs Team Lead+) |
| Author not showing | Check approval status and filters |
| Attendance not saving | Verify employee_id and RLS policies |
| Task not visible | Verify assigned_to or assigned_by matches your ID |

## Support Contacts

- **Technical Issues**: Check error logs (Admin only)
- **Permission Issues**: Contact your Manager or HR
- **Account Issues**: Contact system Admin

## Important Notes

- ⚠️ **Always match auth.users.id with employees.id** when creating users
- ⚠️ **RLS policies protect data** - users can only see what they're allowed to
- ⚠️ **Roles are case-sensitive** - use exact values: Employee, Team Lead, Manager, HR, Admin
- ⚠️ **Attendance is date-based** - one record per day per employee
- ⚠️ **Authors need approval** - unless created by Manager/HR/Admin

## Feature Status

✅ **Fully Working:**
- Authentication & Authorization
- Attendance Management
- Author Management (with approval workflow)
- Paper Management
- Task Management
- Notifications
- Error Logging
- Dashboard
- RLS Policies

🔒 **Security Features:**
- Row Level Security on all tables
- Role-based access control
- Secure authentication
- Error logging & monitoring

---

**Version**: 1.0.0
**Last Updated**: October 2025
**Database**: Supabase PostgreSQL
**Frontend**: React + TypeScript + Tailwind
