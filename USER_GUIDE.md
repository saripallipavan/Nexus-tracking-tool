# Nexus - Complete User Guide

## Table of Contents
1. [Overview](#overview)
2. [User Roles & Permissions](#user-roles--permissions)
3. [Features Guide](#features-guide)
4. [Database Schema](#database-schema)
5. [How to Create Users](#how-to-create-users)
6. [Troubleshooting](#troubleshooting)

---

## Overview

Nexus is a comprehensive research paper and employee management system built with React, TypeScript, and Supabase. It provides tools for managing employees, tracking attendance, handling research papers, managing authors, and assigning tasks.

### Tech Stack
- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Authentication)
- **UI Components**: Lucide React Icons
- **Build Tool**: Vite

---

## User Roles & Permissions

### Role Hierarchy
The system has 5 distinct roles with different permission levels:

#### 1. **Admin** (Highest Permission)
**Can do:**
- Everything that other roles can do
- Create and manage statuses for papers
- View all error logs
- Approve authors instantly upon creation
- Manage all employees
- Access all system features

**Use case:** System administrators, top management

#### 2. **HR**
**Can do:**
- Manage employee onboarding and offboarding
- Approve authors
- Create and manage employees
- View and approve attendance records
- Access HR-specific features

**Use case:** Human Resources personnel

#### 3. **Manager**
**Can do:**
- Create and assign tasks
- Approve authors
- Approve attendance records
- View team members' work
- Update papers

**Use case:** Department managers, project managers

#### 4. **Team Lead**
**Can do:**
- Create and assign tasks
- View assigned papers and tasks
- Update task statuses
- Manage team workflows

**Use case:** Team leaders, senior researchers

#### 5. **Employee** (Base Permission)
**Can do:**
- View and update assigned tasks
- Clock in/out for attendance
- Create papers
- Submit authors (requires approval)
- View personal notifications

**Use case:** Regular staff members, researchers

---

## Features Guide

### 1. Dashboard
**Access:** All users

The dashboard provides an overview of:
- Personal stats (papers, tasks, notifications)
- Quick navigation to different modules
- Recent activity

### 2. Attendance Management
**Access:** All users

**Features:**
- **Clock In/Out**: Record daily attendance with timestamp
- **View History**: See past 30 days of attendance records
- **Work Mode**: Track office/WFH status
- **Time Calculation**: Automatic calculation of hours worked

**How to use:**
1. Navigate to "Attendance" from the main menu
2. Click "Clock In" at the start of your workday
3. Click "Clock Out" when leaving
4. View your attendance history in the table below

### 3. Author Management
**Access:** All users (with different permissions)

**Features:**
- **Add Authors**: Create new author profiles
- **Approve Authors**: Managers/HR/Admin can approve pending authors
- **Filter**: View all, approved, or pending authors
- **View Details**: ORCID, affiliation, contact information

**How to add an author:**
1. Click "Add Author" button
2. Fill in the form:
   - Name (required)
   - Email (required)
   - Phone (optional)
   - Affiliation (optional)
   - ORCID (optional)
   - Notes (optional)
3. Submit the form
4. If you're Manager/HR/Admin, author is auto-approved
5. Otherwise, awaits approval

**Approval status:**
- 🟢 **Approved**: Author is verified and can be assigned to papers
- 🟡 **Pending**: Awaiting approval from Manager/HR/Admin

### 4. Paper Management
**Access:** All users

**Features:**
- **Create Papers**: Submit new research papers
- **Track Status**: Monitor paper progress through workflow
- **Assign Authors**: Link corresponding authors to papers
- **Filter by Type**: View long papers, short papers, or all

**How to create a paper:**
1. Click "New Paper" button
2. Fill in details:
   - Title (required)
   - Type: Long Paper or Short Paper (required)
   - Subject Area (optional)
   - Status (optional)
   - Corresponding Author (optional)
   - Description (optional)
   - File URL (optional)
3. Submit the form

**Paper Statuses:**
- Submitted
- Under Review
- Revisions Required
- Accepted
- Published

### 5. Task Management
**Access:** Team Leads, Managers, Admins can create; All can view assigned

**Features:**
- **Create Tasks**: Assign work to team members
- **Track Progress**: Monitor task status
- **Set Priorities**: Low, Medium, High
- **Set Deadlines**: Due date tracking
- **Filter & Search**: Find tasks quickly

**How to create a task:** (Manager/Team Lead/Admin only)
1. Click "Create Task" button
2. Fill in details:
   - Title (required)
   - Type: Long Paper or Short Paper (required)
   - Priority: Low/Medium/High (required)
   - Assign To: Select employee (required)
   - Deadline (optional)
   - Description (optional)
   - File URL (optional)
3. Submit the form

**Task Statuses:**
- **Not Started**: Task hasn't been begun
- **In Progress**: Currently being worked on
- **Under Review**: Completed, awaiting review
- **Done**: Completed and approved

**Updating task status:**
- Assignees can update their task status via dropdown
- Status updates are instant

### 6. Notifications
**Access:** All users

- View personal notifications
- Mark as read/unread
- Receive alerts for:
  - New task assignments
  - Paper status changes
  - System announcements
  - HR updates

---

## Database Schema

### Core Tables

#### `employees`
Stores all employee information
- `id`: UUID (matches auth.users.id)
- `name`: Full name
- `email`: Email address (unique)
- `phone`: Contact number
- `department`: Department name
- `role`: Admin | HR | Manager | Team Lead | Employee
- `manager_id`: References employees(id)
- `skills`: Text array
- `status`: active | probation | exited

#### `attendance`
Tracks employee attendance
- `id`: UUID
- `employee_id`: References employees(id)
- `date`: Date of attendance
- `clock_in`: Timestamp
- `clock_out`: Timestamp
- `wifi_ssid`: Network information
- `ip_address`: IP tracking
- `work_mode`: office | wfh
- `status`: present | absent | on_leave
- `leave_type`: casual | sick | annual | wfh

#### `authors`
Research authors and contributors
- `id`: UUID
- `name`: Full name
- `email`: Email (unique)
- `phone`: Contact
- `affiliation`: Institution
- `orcid`: ORCID identifier (unique)
- `notes`: Additional info
- `approved_by`: References employees(id)

#### `papers`
Research papers
- `id`: UUID
- `title`: Paper title
- `type`: long_paper | short_paper
- `subject_area`: Research field
- `description`: Abstract
- `status_id`: References statuses(id)
- `file_url`: Document link
- `corresponding_author_id`: References authors(id)
- `created_by`: References employees(id)
- `approved_by`: References employees(id)

#### `tasks`
Work assignments
- `id`: UUID
- `title`: Task name
- `type`: long_paper | short_paper
- `description`: Task details
- `assigned_to`: References employees(id)
- `assigned_by`: References employees(id)
- `status`: not_started | in_progress | under_review | done
- `deadline`: Due date
- `priority`: low | medium | high
- `file_url`: Related file

#### `statuses`
Workflow statuses for papers
- `id`: UUID
- `name`: Status name (unique)
- `color`: Hex color code
- `order_index`: Sort order
- `created_by`: References employees(id)

#### `notifications`
User notifications
- `id`: UUID
- `recipient_id`: References employees(id)
- `type`: task | attendance | paper | author | hr | system
- `message`: Notification text
- `is_read`: Boolean

#### `error_logs`
System error tracking
- `id`: UUID
- `error_type`: NETWORK | API | VALIDATION | AUTH | DATABASE | UNKNOWN
- `severity`: LOW | MEDIUM | HIGH | CRITICAL
- `message`: Technical message
- `user_message`: User-friendly message
- `user_id`: References employees(id)
- `timestamp`: When error occurred

---

## How to Create Users

### Method 1: Through Authentication (Recommended)

1. **User Registration:**
   ```
   Users register through the login page:
   - Email
   - Password
   ```

2. **Create Employee Record:**
   After a user registers, an admin must create their employee record:

   ```sql
   INSERT INTO employees (id, name, email, phone, department, role, status)
   VALUES (
     'USER_AUTH_ID',  -- Get this from auth.users table
     'John Doe',
     'john.doe@company.com',
     '+1-555-0100',
     'Research',
     'Employee',  -- Or any role
     'active'
   );
   ```

3. **Find Auth User ID:**
   ```sql
   SELECT id, email FROM auth.users WHERE email = 'john.doe@company.com';
   ```

### Method 2: Create Complete User via SQL

```sql
-- This creates both auth user and employee record
-- Note: This requires service role access

-- 1. Create auth user (done through Supabase Auth UI or API)
-- 2. Then create employee record with matching ID

INSERT INTO employees (
  id,
  name,
  email,
  phone,
  department,
  role,
  manager_id,
  skills,
  status
)
VALUES (
  'auth-user-uuid-here',
  'Jane Smith',
  'jane.smith@company.com',
  '+1-555-0200',
  'Editorial',
  'Manager',
  NULL,  -- or manager's UUID
  ARRAY['Editing', 'Management', 'Reviews'],
  'active'
);
```

### Changing User Roles

```sql
UPDATE employees
SET role = 'Manager'
WHERE email = 'user@company.com';
```

### Available Roles
- `'Employee'` - Default role
- `'Team Lead'` - Can create tasks
- `'Manager'` - Can create tasks, approve authors
- `'HR'` - Can manage onboarding/offboarding
- `'Admin'` - Full system access

---

## Troubleshooting

### Issue: Cannot add author
**Solution:** Check if you're authenticated. All authenticated users can add authors.

### Issue: Cannot create tasks
**Solution:** Only Team Leads, Managers, and Admins can create tasks. Check your role.

### Issue: Employee data not showing after login
**Solution:** Ensure an employee record exists in the `employees` table with the same `id` as the auth user.

```sql
-- Check if employee record exists
SELECT * FROM employees WHERE id = 'your-auth-user-id';

-- If not, create one
INSERT INTO employees (id, name, email, role, status)
VALUES ('your-auth-user-id', 'Your Name', 'your@email.com', 'Employee', 'active');
```

### Issue: Cannot see other users' data
**Solution:** This is by design. Row Level Security (RLS) policies restrict data access based on role and ownership.

### Issue: Task not showing in list
**Solution:** Tasks only show to the assigned employee and the person who assigned it. Check the `assigned_to` field.

### Issue: Author not showing after creation
**Solution:** If you're not Manager/HR/Admin, your author needs approval. It will appear in "Pending Approval" filter.

### Issue: Cannot update paper status
**Solution:** Only paper creators and Managers can update papers. Check permissions.

---

## Security Features

### Row Level Security (RLS)
All tables have RLS enabled with policies that:
- Restrict data access based on user role
- Ensure users can only see/modify their own data (unless they have elevated permissions)
- Protect sensitive information

### Authentication
- Email/password authentication via Supabase Auth
- Session management
- Secure password storage

### Data Validation
- Required fields enforced at database level
- Unique constraints on emails, ORCID, etc.
- Foreign key relationships maintain data integrity

---

## Best Practices

1. **Regular Attendance**: Clock in/out daily for accurate time tracking
2. **Task Updates**: Update task status regularly to keep team informed
3. **Author Approval**: Managers/HR/Admin should review pending authors promptly
4. **Paper Status**: Keep paper status current for workflow transparency
5. **Notifications**: Check notifications regularly for updates

---

## Support

For technical issues or questions:
1. Check the error logs (Admins only)
2. Verify your role has required permissions
3. Ensure employee record exists for your auth account
4. Contact system administrator

---

## Version Information

- **App Version**: 1.0.0
- **Database Version**: Latest migration applied
- **Last Updated**: October 2025
