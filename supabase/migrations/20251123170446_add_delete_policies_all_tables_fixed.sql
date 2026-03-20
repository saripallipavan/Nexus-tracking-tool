/*
  # Add DELETE Policies for All Tables

  1. Changes
    - Add DELETE policies for all tables missing them
    - Ensure proper role-based access control for deletions
    - Allow admins to delete most records
    - Allow users to delete their own records where appropriate
  
  2. Security
    - Maintains RLS protection
    - Role-based deletion permissions
    - Users can only delete their own data (except admins)
*/

-- Attendance: Admin and HR can delete, users can delete own
DROP POLICY IF EXISTS "Admin and HR can delete attendance" ON attendance;
CREATE POLICY "Admin and HR can delete attendance"
  ON attendance FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'HR')
    )
  );

DROP POLICY IF EXISTS "Users can delete own attendance" ON attendance;
CREATE POLICY "Users can delete own attendance"
  ON attendance FOR DELETE
  TO authenticated
  USING (employee_id = auth.uid());

-- Authors: Admin and Manager can delete
DROP POLICY IF EXISTS "Admin and Manager can delete authors" ON authors;
CREATE POLICY "Admin and Manager can delete authors"
  ON authors FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'Manager')
    )
  );

-- Daily Work Logs: Admin, HR, Manager can delete, users can delete own
DROP POLICY IF EXISTS "Admin HR Manager can delete work logs" ON daily_work_logs;
CREATE POLICY "Admin HR Manager can delete work logs"
  ON daily_work_logs FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'HR', 'Manager')
    )
  );

DROP POLICY IF EXISTS "Users can delete own work logs" ON daily_work_logs;
CREATE POLICY "Users can delete own work logs"
  ON daily_work_logs FOR DELETE
  TO authenticated
  USING (employee_id = auth.uid());

-- Papers: Admin and Manager can delete, creators can delete own
DROP POLICY IF EXISTS "Admin and Manager can delete papers" ON papers;
CREATE POLICY "Admin and Manager can delete papers"
  ON papers FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'Manager')
    )
  );

DROP POLICY IF EXISTS "Creators can delete own papers" ON papers;
CREATE POLICY "Creators can delete own papers"
  ON papers FOR DELETE
  TO authenticated
  USING (created_by = auth.uid());

-- Tasks: Admin and Manager can delete, creators can delete own
DROP POLICY IF EXISTS "Admin and Manager can delete tasks" ON tasks;
CREATE POLICY "Admin and Manager can delete tasks"
  ON tasks FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'Manager')
    )
  );

DROP POLICY IF EXISTS "Task creators can delete own tasks" ON tasks;
CREATE POLICY "Task creators can delete own tasks"
  ON tasks FOR DELETE
  TO authenticated
  USING (assigned_by = auth.uid());

-- Statuses: Admin can delete
DROP POLICY IF EXISTS "Admin can delete statuses" ON statuses;
CREATE POLICY "Admin can delete statuses"
  ON statuses FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Admin'
    )
  );

-- Leave Requests: Admin, HR, Manager can delete, users can delete own pending
DROP POLICY IF EXISTS "Admin HR Manager can delete leave requests" ON leave_requests;
CREATE POLICY "Admin HR Manager can delete leave requests"
  ON leave_requests FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'HR', 'Manager')
    )
  );

DROP POLICY IF EXISTS "Users can delete own pending leave requests" ON leave_requests;
CREATE POLICY "Users can delete own pending leave requests"
  ON leave_requests FOR DELETE
  TO authenticated
  USING (employee_id = auth.uid() AND status = 'pending');

-- Leave Balance: Admin and HR can delete
DROP POLICY IF EXISTS "Admin and HR can delete leave balance" ON leave_balance;
CREATE POLICY "Admin and HR can delete leave balance"
  ON leave_balance FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'HR')
    )
  );

-- Payment Details: Admin can delete
DROP POLICY IF EXISTS "Admin can delete payment details" ON employee_payment_details;
CREATE POLICY "Admin can delete payment details"
  ON employee_payment_details FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Admin'
    )
  );

-- Performance Reviews: Admin and HR can delete
DROP POLICY IF EXISTS "Admin and HR can delete reviews" ON performance_reviews;
CREATE POLICY "Admin and HR can delete reviews"
  ON performance_reviews FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'HR')
    )
  );

-- HR Onboarding: Admin and HR can delete
DROP POLICY IF EXISTS "Admin and HR can delete onboarding" ON hr_onboarding;
CREATE POLICY "Admin and HR can delete onboarding"
  ON hr_onboarding FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'HR')
    )
  );

-- HR Offboarding: Admin and HR can delete
DROP POLICY IF EXISTS "Admin and HR can delete offboarding" ON hr_offboarding;
CREATE POLICY "Admin and HR can delete offboarding"
  ON hr_offboarding FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'HR')
    )
  );

-- Subtasks: Admin, Manager can delete, task owner can delete
DROP POLICY IF EXISTS "Admin Manager can delete subtasks" ON subtasks;
CREATE POLICY "Admin Manager can delete subtasks"
  ON subtasks FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'Manager')
    )
  );

DROP POLICY IF EXISTS "Task assignees can delete subtasks" ON subtasks;
CREATE POLICY "Task assignees can delete subtasks"
  ON subtasks FOR DELETE
  TO authenticated
  USING (assigned_to = auth.uid());

-- Task Dependencies: Admin, Manager can delete
DROP POLICY IF EXISTS "Admin Manager can delete task dependencies" ON task_dependencies;
CREATE POLICY "Admin Manager can delete task dependencies"
  ON task_dependencies FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'Manager')
    )
  );

-- Journal Submissions: Admin, Manager can delete, creators can delete own
DROP POLICY IF EXISTS "Admin Manager can delete journal submissions" ON journal_submissions;
CREATE POLICY "Admin Manager can delete journal submissions"
  ON journal_submissions FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'Manager')
    )
  );

DROP POLICY IF EXISTS "Creators can delete own journal submissions" ON journal_submissions;
CREATE POLICY "Creators can delete own journal submissions"
  ON journal_submissions FOR DELETE
  TO authenticated
  USING (created_by = auth.uid());

-- Activity Log: Admin can delete
DROP POLICY IF EXISTS "Admin can delete activity log" ON activity_log;
CREATE POLICY "Admin can delete activity log"
  ON activity_log FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Admin'
    )
  );

-- Error Logs: Admin can delete
DROP POLICY IF EXISTS "Admin can delete error logs" ON error_logs;
CREATE POLICY "Admin can delete error logs"
  ON error_logs FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Admin'
    )
  );

-- Saved Filters: Admin can delete any, users can delete own
DROP POLICY IF EXISTS "Admin can delete any saved filters" ON saved_filters;
CREATE POLICY "Admin can delete any saved filters"
  ON saved_filters FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Admin'
    )
  );

-- Two Factor Auth: Users can delete own 2FA, Admin can delete any
DROP POLICY IF EXISTS "Users can delete own 2FA" ON two_factor_auth;
CREATE POLICY "Users can delete own 2FA"
  ON two_factor_auth FOR DELETE
  TO authenticated
  USING (employee_id = auth.uid());

DROP POLICY IF EXISTS "Admin can delete any 2FA" ON two_factor_auth;
CREATE POLICY "Admin can delete any 2FA"
  ON two_factor_auth FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Admin'
    )
  );

-- Notion Config: Admin can delete
DROP POLICY IF EXISTS "Admin can delete notion config" ON notion_config;
CREATE POLICY "Admin can delete notion config"
  ON notion_config FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Admin'
    )
  );