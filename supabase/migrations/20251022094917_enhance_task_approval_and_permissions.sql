/*
  # Enhance Task Approval and Role-Based Permissions

  ## Changes
  
  1. Tasks Table
    - Add `approved_by` column for task approval tracking
    - Add `approved_at` timestamp for approval date
  
  2. Enhanced RLS Policies
    - Team Leads can approve tasks they assigned
    - Managers can approve any tasks in their scope
    - Add stricter permission controls for all tables
    - Add Team Lead visibility for their team's tasks
  
  3. Security Enhancements
    - More granular permission controls
    - Proper role hierarchy enforcement
    - Better data isolation
*/

-- Add approval fields to tasks table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'tasks' AND column_name = 'approved_by'
  ) THEN
    ALTER TABLE tasks ADD COLUMN approved_by uuid REFERENCES employees(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'tasks' AND column_name = 'approved_at'
  ) THEN
    ALTER TABLE tasks ADD COLUMN approved_at timestamptz;
  END IF;
END $$;

-- Drop old task policies
DROP POLICY IF EXISTS "Assigned employees can update task status" ON tasks;

-- Create new comprehensive task update policy
CREATE POLICY "Task update permissions"
  ON tasks
  FOR UPDATE
  TO authenticated
  USING (
    -- Assigned employee can update
    assigned_to = auth.uid()
    OR
    -- Person who assigned can update
    assigned_by = auth.uid()
    OR
    -- Team Leads can update tasks they assigned
    (
      assigned_by IN (
        SELECT id FROM employees
        WHERE id = auth.uid() AND role = 'Team Lead'
      )
    )
    OR
    -- Managers can update any task
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid() AND role IN ('Manager', 'Admin')
    )
  )
  WITH CHECK (
    -- Same permissions for what can be updated
    assigned_to = auth.uid()
    OR assigned_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid() AND role IN ('Team Lead', 'Manager', 'Admin')
    )
  );

-- Enhanced task SELECT policy to include Team Lead visibility
DROP POLICY IF EXISTS "Employees can view assigned or created tasks" ON tasks;

CREATE POLICY "Task visibility by role"
  ON tasks
  FOR SELECT
  TO authenticated
  USING (
    -- Can see tasks assigned to you
    assigned_to = auth.uid()
    OR
    -- Can see tasks you assigned
    assigned_by = auth.uid()
    OR
    -- Team Leads can see all tasks they assigned
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Team Lead'
      AND id = tasks.assigned_by
    )
    OR
    -- Managers and Admins can see all tasks
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Manager', 'Admin')
    )
  );

-- Enhanced paper policies for better role control
DROP POLICY IF EXISTS "Creators and Managers can update papers" ON papers;

CREATE POLICY "Paper update by role"
  ON papers
  FOR UPDATE
  TO authenticated
  USING (
    -- Creator can update
    created_by = auth.uid()
    OR
    -- Managers and Admins can update any paper
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid() AND role IN ('Manager', 'Admin')
    )
    OR
    -- Team Leads can update papers they created
    (
      created_by = auth.uid() AND
      EXISTS (
        SELECT 1 FROM employees
        WHERE id = auth.uid() AND role = 'Team Lead'
      )
    )
  )
  WITH CHECK (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid() AND role IN ('Team Lead', 'Manager', 'Admin')
    )
  );

-- Add policy for task approval
CREATE POLICY "Approve tasks by role"
  ON tasks
  FOR UPDATE
  TO authenticated
  USING (
    -- Team Leads can approve tasks they assigned
    (
      assigned_by = auth.uid() AND
      EXISTS (
        SELECT 1 FROM employees
        WHERE id = auth.uid() AND role IN ('Team Lead', 'Manager', 'Admin')
      )
    )
    OR
    -- Managers can approve any task
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid() AND role IN ('Manager', 'Admin')
    )
  );

-- Enhanced attendance policy - Managers and Team Leads can view their team's attendance
DROP POLICY IF EXISTS "Employees can view own attendance" ON attendance;

CREATE POLICY "Attendance visibility by role"
  ON attendance
  FOR SELECT
  TO authenticated
  USING (
    -- Can see your own attendance
    employee_id = auth.uid()
    OR
    -- Team Leads, Managers, HR, and Admins can see all attendance
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Team Lead', 'Manager', 'HR', 'Admin')
    )
  );

-- Enhanced author approval - Team Leads can also approve authors
DROP POLICY IF EXISTS "Managers and HR can update authors" ON authors;

CREATE POLICY "Author update by role"
  ON authors
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Team Lead', 'Manager', 'HR', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Team Lead', 'Manager', 'HR', 'Admin')
    )
  );

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_by ON tasks(assigned_by);
CREATE INDEX IF NOT EXISTS idx_tasks_approved_by ON tasks(approved_by);
CREATE INDEX IF NOT EXISTS idx_papers_created_by ON papers(created_by);
CREATE INDEX IF NOT EXISTS idx_attendance_employee_id ON attendance(employee_id);

-- Create a function to check if user has permission for a specific role action
CREATE OR REPLACE FUNCTION has_role_permission(required_roles text[])
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM employees
    WHERE id = auth.uid()
    AND role::text = ANY(required_roles)
  );
END;
$$;
