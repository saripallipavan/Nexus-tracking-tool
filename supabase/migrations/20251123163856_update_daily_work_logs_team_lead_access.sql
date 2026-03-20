/*
  # Update Daily Work Logs RLS for Team Lead Access

  1. Changes
    - Update "Managers and HR can view all work logs" policy to include Team Lead
    - Team Leads can now view all work logs in the system
  
  2. Security
    - Maintains RLS protection
    - Team Lead gets same visibility as Manager, HR, and Admin
*/

-- Drop existing policy
DROP POLICY IF EXISTS "Managers and HR can view all work logs" ON daily_work_logs;

-- Create updated policy that includes Team Lead
CREATE POLICY "Managers, Team Lead, HR and Admin can view all work logs"
  ON daily_work_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Manager', 'Team Lead', 'HR', 'Admin')
    )
  );

COMMENT ON POLICY "Managers, Team Lead, HR and Admin can view all work logs" ON daily_work_logs 
IS 'Allows managers, team leads, HR, and admins to view all daily work logs for oversight and reporting';