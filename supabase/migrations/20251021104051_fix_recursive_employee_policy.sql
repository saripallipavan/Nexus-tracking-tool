/*
  # Fix Recursive Employee Policy

  ## Problem
  The employee SELECT policy was causing infinite recursion because it queries
  the employees table within the policy itself.

  ## Solution
  Simplify the policy to allow authenticated users to view their own record
  and all active employees without recursive queries.
*/

-- Drop all existing employee policies
DROP POLICY IF EXISTS "Employees can view all active employees" ON employees;
DROP POLICY IF EXISTS "Users can insert own employee record or HR/Admin can insert" ON employees;
DROP POLICY IF EXISTS "HR and Admin can update employees" ON employees;

-- Simple SELECT policy: allow users to see their own record and all active employees
CREATE POLICY "Authenticated users can view employees"
  ON employees FOR SELECT
  TO authenticated
  USING (
    id = auth.uid() OR status = 'active'
  );

-- Allow users to insert their own employee record (for sign-up)
CREATE POLICY "Users can create own employee record"
  ON employees FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- Allow users to update their own record, but restrict role changes
CREATE POLICY "Users can update own basic info"
  ON employees FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = (SELECT role FROM employees WHERE id = auth.uid()));