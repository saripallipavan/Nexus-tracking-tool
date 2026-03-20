/*
  # Create Leave Requests Table

  1. New Tables
    - `leave_requests`
      - `id` (uuid, primary key)
      - `employee_id` (uuid, foreign key to employees)
      - `leave_type` (leave_type enum)
      - `start_date` (date)
      - `end_date` (date)
      - `reason` (text)
      - `status` (text with check constraint)
      - `approved_by` (uuid, foreign key to employees, nullable)
      - `approved_at` (timestamptz, nullable)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
  
  2. Security
    - Enable RLS on `leave_requests` table
    - Add policy for employees to view own requests
    - Add policy for employees to create own requests
    - Add policy for employees to update own pending requests
    - Add policy for managers/HR to view all requests
    - Add policy for managers/HR to approve requests
  
  3. Performance
    - Add indexes for employee_id, status, and date ranges
*/

CREATE TABLE IF NOT EXISTS leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  leave_type leave_type NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text DEFAULT '',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by uuid REFERENCES employees(id) ON DELETE SET NULL,
  approved_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_date_range CHECK (end_date >= start_date)
);

-- Enable RLS
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;

-- Employees can view their own leave requests
DROP POLICY IF EXISTS "Employees can view own leave requests" ON leave_requests;
CREATE POLICY "Employees can view own leave requests"
  ON leave_requests FOR SELECT
  TO authenticated
  USING (employee_id = auth.uid());

-- Employees can create their own leave requests
DROP POLICY IF EXISTS "Employees can create own leave requests" ON leave_requests;
CREATE POLICY "Employees can create own leave requests"
  ON leave_requests FOR INSERT
  TO authenticated
  WITH CHECK (employee_id = auth.uid());

-- Employees can update their own pending leave requests
DROP POLICY IF EXISTS "Employees can update own pending requests" ON leave_requests;
CREATE POLICY "Employees can update own pending requests"
  ON leave_requests FOR UPDATE
  TO authenticated
  USING (employee_id = auth.uid() AND status = 'pending')
  WITH CHECK (employee_id = auth.uid() AND status = 'pending');

-- Managers and HR can view all leave requests
DROP POLICY IF EXISTS "Managers and HR can view all requests" ON leave_requests;
CREATE POLICY "Managers and HR can view all requests"
  ON leave_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Manager', 'HR', 'Admin')
    )
  );

-- Managers and HR can approve/reject leave requests
DROP POLICY IF EXISTS "Managers and HR can update requests" ON leave_requests;
CREATE POLICY "Managers and HR can update requests"
  ON leave_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Manager', 'HR', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Manager', 'HR', 'Admin')
    )
  );

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_leave_requests_employee_id ON leave_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON leave_requests(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_created_at ON leave_requests(created_at DESC);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_leave_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_leave_requests_updated_at ON leave_requests;
CREATE TRIGGER trigger_update_leave_requests_updated_at
  BEFORE UPDATE ON leave_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_leave_requests_updated_at();

-- Add comments for documentation
COMMENT ON TABLE leave_requests IS 'Stores employee leave requests and their approval status';
COMMENT ON COLUMN leave_requests.leave_type IS 'Type of leave (casual, sick, annual, wfh)';
COMMENT ON COLUMN leave_requests.start_date IS 'First day of leave';
COMMENT ON COLUMN leave_requests.end_date IS 'Last day of leave';
COMMENT ON COLUMN leave_requests.status IS 'Request status: pending, approved, or rejected';
COMMENT ON COLUMN leave_requests.approved_by IS 'Manager/HR who approved or rejected the request';
COMMENT ON COLUMN leave_requests.approved_at IS 'Timestamp when request was approved/rejected';