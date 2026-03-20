/*
  # Fix Employee Insert Policy for New Sign-ups

  ## Changes
  - Update the employee INSERT policy to allow users to create their own employee record during sign-up
  - This enables the sign-up flow to work properly without requiring an existing HR/Admin
*/

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "HR and Admin can insert employees" ON employees;

-- Create a new policy that allows self-insertion or HR/Admin insertion
CREATE POLICY "Users can insert own employee record or HR/Admin can insert"
  ON employees FOR INSERT
  TO authenticated
  WITH CHECK (
    id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  );