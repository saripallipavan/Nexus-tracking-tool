/*
  # Fix All Recursive Employee Policies (v2)

  ## Problem
  The INSERT, UPDATE, and DELETE policies on employees table have recursive subqueries
  that check the employees table while operating on the employees table, causing 500 errors.

  ## Solution
  Remove the recursive subqueries and use a simpler approach that doesn't require
  checking the employees table during operations. We'll use a security definer function
  in the public schema to safely get the user's role.

  ## Changes
  - Create a helper function to get current user's role (in public schema)
  - Drop all existing policies with recursive checks
  - Create new policies using the helper function
*/

-- Create a function to get the current user's role
-- This function is security definer to bypass RLS and avoid recursion
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS employee_role
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT role FROM public.employees WHERE id = auth.uid() LIMIT 1;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated;

-- Drop existing policies with recursive checks
DROP POLICY IF EXISTS "HR, Manager, and Admin can create employees" ON employees;
DROP POLICY IF EXISTS "HR, Manager, and Admin can update employees" ON employees;
DROP POLICY IF EXISTS "Only Admin can delete employees" ON employees;

-- INSERT: Only HR, Manager, and Admin can create employees
CREATE POLICY "HR, Manager, and Admin can create employees"
  ON employees FOR INSERT
  TO authenticated
  WITH CHECK (
    public.get_current_user_role() IN ('HR', 'Manager', 'Admin')
  );

-- UPDATE: Only HR, Manager, and Admin can update employees
CREATE POLICY "HR, Manager, and Admin can update employees"
  ON employees FOR UPDATE
  TO authenticated
  USING (
    public.get_current_user_role() IN ('HR', 'Manager', 'Admin')
  )
  WITH CHECK (
    public.get_current_user_role() IN ('HR', 'Manager', 'Admin')
  );

-- DELETE: Only Admin can delete employees
CREATE POLICY "Only Admin can delete employees"
  ON employees FOR DELETE
  TO authenticated
  USING (
    public.get_current_user_role() = 'Admin'
  );
