/*
  # Create Employee Payment Details Table

  1. New Tables
    - `employee_payment_details`
      - `id` (uuid, primary key)
      - `employee_id` (uuid, foreign key to employees)
      - `account_holder_name` (text)
      - `bank_name` (text)
      - `account_number` (text, encrypted)
      - `ifsc_code` (text)
      - `pan_number` (text)
      - `upi_id` (text, nullable)
      - `payment_method` (text: bank_transfer, upi, check)
      - `status` (text: pending, approved, rejected)
      - `approved_by` (uuid, foreign key to employees, nullable)
      - `approved_at` (timestamptz, nullable)
      - `rejection_reason` (text, nullable)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
  
  2. Security
    - Enable RLS on `employee_payment_details` table
    - Employees can view and update their own details
    - Admins and Managers can view all payment details
    - Admins and Managers can approve/reject payment details
  
  3. Performance
    - Add indexes for employee_id and status
*/

CREATE TABLE IF NOT EXISTS employee_payment_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL UNIQUE,
  account_holder_name text NOT NULL,
  bank_name text NOT NULL,
  account_number text NOT NULL,
  ifsc_code text NOT NULL,
  pan_number text NOT NULL,
  upi_id text,
  payment_method text DEFAULT 'bank_transfer' CHECK (payment_method IN ('bank_transfer', 'upi', 'check')),
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by uuid REFERENCES employees(id) ON DELETE SET NULL,
  approved_at timestamptz,
  rejection_reason text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE employee_payment_details ENABLE ROW LEVEL SECURITY;

-- Employees can view their own payment details
DROP POLICY IF EXISTS "Employees can view own payment details" ON employee_payment_details;
CREATE POLICY "Employees can view own payment details"
  ON employee_payment_details FOR SELECT
  TO authenticated
  USING (employee_id = auth.uid());

-- Employees can insert their own payment details
DROP POLICY IF EXISTS "Employees can insert own payment details" ON employee_payment_details;
CREATE POLICY "Employees can insert own payment details"
  ON employee_payment_details FOR INSERT
  TO authenticated
  WITH CHECK (employee_id = auth.uid());

-- Employees can update their own pending payment details
DROP POLICY IF EXISTS "Employees can update own pending details" ON employee_payment_details;
CREATE POLICY "Employees can update own pending details"
  ON employee_payment_details FOR UPDATE
  TO authenticated
  USING (employee_id = auth.uid() AND status = 'pending')
  WITH CHECK (employee_id = auth.uid());

-- Admins and Managers can view all payment details
DROP POLICY IF EXISTS "Admins and Managers can view all payment details" ON employee_payment_details;
CREATE POLICY "Admins and Managers can view all payment details"
  ON employee_payment_details FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'Manager')
    )
  );

-- Admins and Managers can approve/reject payment details
DROP POLICY IF EXISTS "Admins and Managers can approve payment details" ON employee_payment_details;
CREATE POLICY "Admins and Managers can approve payment details"
  ON employee_payment_details FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'Manager')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'Manager')
    )
  );

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_payment_details_employee_id ON employee_payment_details(employee_id);
CREATE INDEX IF NOT EXISTS idx_payment_details_status ON employee_payment_details(status);
CREATE INDEX IF NOT EXISTS idx_payment_details_created_at ON employee_payment_details(created_at DESC);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_payment_details_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_payment_details_updated_at ON employee_payment_details;
CREATE TRIGGER trigger_update_payment_details_updated_at
  BEFORE UPDATE ON employee_payment_details
  FOR EACH ROW
  EXECUTE FUNCTION update_payment_details_updated_at();

-- Add comments for documentation
COMMENT ON TABLE employee_payment_details IS 'Stores employee payment/banking details with approval workflow';
COMMENT ON COLUMN employee_payment_details.account_number IS 'Bank account number (should be encrypted in production)';
COMMENT ON COLUMN employee_payment_details.status IS 'Approval status: pending, approved, or rejected';
COMMENT ON COLUMN employee_payment_details.payment_method IS 'Preferred payment method: bank_transfer, upi, or check';