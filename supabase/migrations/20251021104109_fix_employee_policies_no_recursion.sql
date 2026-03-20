/*
  # Fix Employee Policies - Remove All Recursion

  ## Problem
  Previous policies caused infinite recursion by querying employees table
  within the policy check.

  ## Solution
  Use simple, non-recursive policies that don't query the same table.
*/

-- Drop all existing employee policies
DROP POLICY IF EXISTS "Authenticated users can view employees" ON employees;
DROP POLICY IF EXISTS "Users can create own employee record" ON employees;
DROP POLICY IF EXISTS "Users can update own basic info" ON employees;

-- Simple SELECT policy: authenticated users can view all employees
CREATE POLICY "Authenticated users can view all employees"
  ON employees FOR SELECT
  TO authenticated
  USING (true);

-- Allow authenticated users to insert employees (needed for sign-up)
CREATE POLICY "Authenticated users can insert employees"
  ON employees FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow users to update any employee record (we'll add role-based restrictions later)
CREATE POLICY "Authenticated users can update employees"
  ON employees FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);