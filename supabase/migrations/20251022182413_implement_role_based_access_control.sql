/*
  # Implement Comprehensive Role-Based Access Control

  ## Overview
  This migration implements strict role-based access control (RBAC) across the application,
  ensuring proper visibility and permissions based on user roles.

  ## Role Hierarchy
  1. **Admin**: Full access to everything
  2. **Manager**: Can view all employees, papers, tasks; manage their department
  3. **Team Lead**: Can view team members, their papers and tasks
  4. **HR**: Can manage employees, onboarding, and user creation
  5. **Employee**: Can view own data and data from direct reports

  ## Changes

  ### 1. Papers Visibility
  - Employees can view their own papers
  - Team Leads, Managers, and Admins can view papers from their team/department
  - Papers created by any employee are visible to Team Lead, Manager, and Admin

  ### 2. Employee Visibility
  - All employees visible to Admin, Manager, Team Lead, and HR
  - Employees can view themselves and their direct reports
  - HR has full visibility for onboarding and management

  ### 3. User Creation and Role Assignment
  - Only HR, Manager, and Admin can create new users
  - Only HR, Manager, and Admin can assign roles

  ### 4. Tasks Visibility
  - Users can view tasks assigned to them
  - Users can view tasks assigned by them
  - Team Leads, Managers, and Admins can view all tasks

  ## Security Notes
  - All policies use auth.uid() for user identification
  - Role checks prevent privilege escalation
  - Foreign key constraints ensure data integrity
*/

-- Drop existing policies to recreate with proper RBAC
DROP POLICY IF EXISTS "Authenticated users can view all employees" ON employees;
DROP POLICY IF EXISTS "Authenticated users can insert employees" ON employees;
DROP POLICY IF EXISTS "Authenticated users can update employees" ON employees;
DROP POLICY IF EXISTS "Employees can view all active employees" ON employees;
DROP POLICY IF EXISTS "HR and Admin can insert employees" ON employees;
DROP POLICY IF EXISTS "HR and Admin can update employees" ON employees;
DROP POLICY IF EXISTS "Authenticated users can view employees" ON employees;

DROP POLICY IF EXISTS "Employees can view papers" ON papers;
DROP POLICY IF EXISTS "Employees can insert papers" ON papers;
DROP POLICY IF EXISTS "Creators and Managers can update papers" ON papers;

DROP POLICY IF EXISTS "Employees can view tasks" ON tasks;
DROP POLICY IF EXISTS "Team leads and managers can assign tasks" ON tasks;
DROP POLICY IF EXISTS "Assigned employees can update task status" ON tasks;

-- EMPLOYEES TABLE POLICIES

-- SELECT: All authenticated users can view active employees
-- Admin, Manager, Team Lead, HR see all; Employees see themselves and reports
CREATE POLICY "Role-based employee viewing"
  ON employees FOR SELECT
  TO authenticated
  USING (
    status = 'active' AND (
      -- Admin, Manager, Team Lead, HR can view all
      EXISTS (
        SELECT 1 FROM employees e
        WHERE e.id = auth.uid()
        AND e.role IN ('Admin', 'Manager', 'Team Lead', 'HR')
      )
      -- Users can view themselves
      OR id = auth.uid()
      -- Managers can view their direct reports
      OR manager_id = auth.uid()
    )
  );

-- INSERT: Only HR, Manager, and Admin can create employees
CREATE POLICY "HR, Manager, and Admin can create employees"
  ON employees FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('HR', 'Manager', 'Admin')
    )
  );

-- UPDATE: Only HR, Manager, and Admin can update employees
CREATE POLICY "HR, Manager, and Admin can update employees"
  ON employees FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('HR', 'Manager', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('HR', 'Manager', 'Admin')
    )
  );

-- DELETE: Only Admin can delete employees
CREATE POLICY "Only Admin can delete employees"
  ON employees FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role = 'Admin'
    )
  );

-- PAPERS TABLE POLICIES

-- SELECT: Role-based paper visibility
-- Papers visible to creator, Team Lead, Manager, and Admin
CREATE POLICY "Role-based paper viewing"
  ON papers FOR SELECT
  TO authenticated
  USING (
    -- Creator can view their own papers
    created_by = auth.uid()
    -- Team Lead, Manager, Admin can view all papers
    OR EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('Team Lead', 'Manager', 'Admin')
    )
  );

-- INSERT: All authenticated employees can create papers
CREATE POLICY "Authenticated employees can create papers"
  ON papers FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
    )
  );

-- UPDATE: Creator, Team Lead, Manager, Admin can update papers
CREATE POLICY "Role-based paper updating"
  ON papers FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('Team Lead', 'Manager', 'Admin')
    )
  )
  WITH CHECK (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('Team Lead', 'Manager', 'Admin')
    )
  );

-- TASKS TABLE POLICIES

-- SELECT: Users can view tasks assigned to/by them, or all if Team Lead/Manager/Admin
CREATE POLICY "Role-based task viewing"
  ON tasks FOR SELECT
  TO authenticated
  USING (
    assigned_to = auth.uid()
    OR assigned_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('Team Lead', 'Manager', 'Admin')
    )
  );

-- INSERT: Team Lead, Manager, Admin can create tasks
CREATE POLICY "Team Lead, Manager, and Admin can create tasks"
  ON tasks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('Team Lead', 'Manager', 'Admin')
    )
  );

-- UPDATE: Assigned user or assigner can update; Team Lead/Manager/Admin can update all
CREATE POLICY "Role-based task updating"
  ON tasks FOR UPDATE
  TO authenticated
  USING (
    assigned_to = auth.uid()
    OR assigned_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('Team Lead', 'Manager', 'Admin')
    )
  )
  WITH CHECK (
    assigned_to = auth.uid()
    OR assigned_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('Team Lead', 'Manager', 'Admin')
    )
  );

-- ATTENDANCE TABLE POLICIES

-- SELECT: Users can view own attendance; Team Lead/Manager/Admin/HR can view all
CREATE POLICY "Role-based attendance viewing"
  ON attendance FOR SELECT
  TO authenticated
  USING (
    employee_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('Team Lead', 'Manager', 'Admin', 'HR')
    )
  );

-- INSERT: Users can create own attendance records
CREATE POLICY "Users can create own attendance"
  ON attendance FOR INSERT
  TO authenticated
  WITH CHECK (employee_id = auth.uid());

-- UPDATE: Users can update own attendance; Team Lead/Manager/Admin/HR can update all
CREATE POLICY "Role-based attendance updating"
  ON attendance FOR UPDATE
  TO authenticated
  USING (
    employee_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('Team Lead', 'Manager', 'Admin', 'HR')
    )
  )
  WITH CHECK (
    employee_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('Team Lead', 'Manager', 'Admin', 'HR')
    )
  );

-- HR_ONBOARDING TABLE POLICIES

-- SELECT: HR, Manager, Admin can view; employees can view own
CREATE POLICY "Role-based onboarding viewing"
  ON hr_onboarding FOR SELECT
  TO authenticated
  USING (
    employee_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('HR', 'Manager', 'Admin')
    )
  );

-- INSERT: Only HR, Manager, Admin can create onboarding records
CREATE POLICY "HR, Manager, Admin can create onboarding records"
  ON hr_onboarding FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('HR', 'Manager', 'Admin')
    )
  );

-- UPDATE: Only HR, Manager, Admin can update onboarding records
CREATE POLICY "HR, Manager, Admin can update onboarding records"
  ON hr_onboarding FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('HR', 'Manager', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = auth.uid()
      AND e.role IN ('HR', 'Manager', 'Admin')
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_employees_role ON employees(role);
CREATE INDEX IF NOT EXISTS idx_employees_manager_id ON employees(manager_id);
CREATE INDEX IF NOT EXISTS idx_papers_created_by ON papers(created_by);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_by ON tasks(assigned_by);
CREATE INDEX IF NOT EXISTS idx_attendance_employee_id ON attendance(employee_id);
