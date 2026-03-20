-- ==========================================
-- CRITICAL: RUN THIS IN SUPABASE SQL EDITOR
-- ==========================================
-- This migration fixes all leave management issues
-- and ensures everything is connected to Supabase
--
-- Time to apply: ~5 seconds
-- Safe to run multiple times: YES
-- ==========================================

-- PART 1: FIX LEAVE BALANCE SCHEMA
-- ==========================================

-- Rename columns safely (only if they exist with old names)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_balance' AND column_name = 'casual_leave') THEN
    ALTER TABLE leave_balance RENAME COLUMN casual_leave TO casual_leave_total;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_balance' AND column_name = 'sick_leave') THEN
    ALTER TABLE leave_balance RENAME COLUMN sick_leave TO sick_leave_total;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_balance' AND column_name = 'annual_leave') THEN
    ALTER TABLE leave_balance RENAME COLUMN annual_leave TO annual_leave_total;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_balance' AND column_name = 'used_casual') THEN
    ALTER TABLE leave_balance RENAME COLUMN used_casual TO casual_leave_used;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_balance' AND column_name = 'used_sick') THEN
    ALTER TABLE leave_balance RENAME COLUMN used_sick TO sick_leave_used;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_balance' AND column_name = 'used_annual') THEN
    ALTER TABLE leave_balance RENAME COLUMN used_annual TO annual_leave_used;
  END IF;
END $$;

-- Fix unique constraint
ALTER TABLE leave_balance DROP CONSTRAINT IF EXISTS leave_balance_employee_id_key;
ALTER TABLE leave_balance DROP CONSTRAINT IF EXISTS leave_balance_employee_year_unique;
ALTER TABLE leave_balance ADD CONSTRAINT leave_balance_employee_year_unique UNIQUE(employee_id, year);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_leave_balance_year ON leave_balance(year);
CREATE INDEX IF NOT EXISTS idx_leave_balance_employee_year ON leave_balance(employee_id, year);

-- ==========================================
-- PART 2: ENSURE NOTIFICATIONS TABLE EXISTS
-- ==========================================

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
  read boolean DEFAULT false,
  link text,
  created_at timestamptz DEFAULT now(),
  read_at timestamptz
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "System can insert notifications" ON notifications;
CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- ==========================================
-- PART 3: ADD PERFORMANCE INDEXES
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_by ON tasks(assigned_by);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_type ON tasks(type);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_papers_created_by ON papers(created_by);
CREATE INDEX IF NOT EXISTS idx_papers_status ON papers(status);
CREATE INDEX IF NOT EXISTS idx_papers_journal_name ON papers(journal_name);

CREATE INDEX IF NOT EXISTS idx_attendance_employee_date ON attendance(employee_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date DESC);

CREATE INDEX IF NOT EXISTS idx_leave_requests_employee ON leave_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON leave_requests(start_date, end_date);

CREATE INDEX IF NOT EXISTS idx_clients_created_by ON clients(created_by);
CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name);

CREATE INDEX IF NOT EXISTS idx_authors_status ON authors(status);
CREATE INDEX IF NOT EXISTS idx_authors_created_by ON authors(created_by);

-- ==========================================
-- PART 4: CREATE HELPER FUNCTIONS
-- ==========================================

-- Trigger to auto-create leave balance for new employees
CREATE OR REPLACE FUNCTION create_leave_balance_for_new_employee()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO leave_balance (
    employee_id,
    year,
    casual_leave_total,
    casual_leave_used,
    sick_leave_total,
    sick_leave_used,
    annual_leave_total,
    annual_leave_used
  )
  VALUES (
    NEW.id,
    EXTRACT(YEAR FROM CURRENT_DATE)::integer,
    12,
    0,
    10,
    0,
    15,
    0
  )
  ON CONFLICT (employee_id, year) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_create_leave_balance ON employees;
CREATE TRIGGER trigger_create_leave_balance
  AFTER INSERT ON employees
  FOR EACH ROW
  EXECUTE FUNCTION create_leave_balance_for_new_employee();

-- ==========================================
-- PART 5: CREATE DAILY WORK LOGS TABLE
-- ==========================================

-- Create daily work logs table
CREATE TABLE IF NOT EXISTS daily_work_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  service text NOT NULL,
  country_set text[] DEFAULT '{}',
  data_collected integer DEFAULT 0 CHECK (data_collected >= 0),
  data_sent integer DEFAULT 0 CHECK (data_sent >= 0),
  clients_contacted integer DEFAULT 0 CHECK (clients_contacted >= 0),
  positive_clients integer DEFAULT 0 CHECK (positive_clients >= 0),
  remarks text DEFAULT '',
  work_status text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT unique_employee_date UNIQUE(employee_id, date),
  CONSTRAINT data_sent_valid CHECK (data_sent <= data_collected),
  CONSTRAINT positive_clients_valid CHECK (positive_clients <= clients_contacted)
);

-- Enable RLS
ALTER TABLE daily_work_logs ENABLE ROW LEVEL SECURITY;

-- Employees can view their own work logs
DROP POLICY IF EXISTS "Employees can view own work logs" ON daily_work_logs;
CREATE POLICY "Employees can view own work logs"
  ON daily_work_logs FOR SELECT
  TO authenticated
  USING (employee_id = auth.uid());

-- Employees can insert their own work logs
DROP POLICY IF EXISTS "Employees can create own work logs" ON daily_work_logs;
CREATE POLICY "Employees can create own work logs"
  ON daily_work_logs FOR INSERT
  TO authenticated
  WITH CHECK (employee_id = auth.uid());

-- Employees can update their own work logs
DROP POLICY IF EXISTS "Employees can update own work logs" ON daily_work_logs;
CREATE POLICY "Employees can update own work logs"
  ON daily_work_logs FOR UPDATE
  TO authenticated
  USING (employee_id = auth.uid())
  WITH CHECK (employee_id = auth.uid());

-- Managers and HR can view all work logs
DROP POLICY IF EXISTS "Managers and HR can view all work logs" ON daily_work_logs;
CREATE POLICY "Managers and HR can view all work logs"
  ON daily_work_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('manager', 'hr', 'admin')
    )
  );

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_daily_work_logs_employee_date ON daily_work_logs(employee_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_work_logs_date ON daily_work_logs(date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_work_logs_employee ON daily_work_logs(employee_id);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_daily_work_logs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_daily_work_logs_updated_at ON daily_work_logs;
CREATE TRIGGER trigger_update_daily_work_logs_updated_at
  BEFORE UPDATE ON daily_work_logs
  FOR EACH ROW
  EXECUTE FUNCTION update_daily_work_logs_updated_at();

-- Helper function to get work log streak for an employee
CREATE OR REPLACE FUNCTION get_work_log_streak(emp_id uuid)
RETURNS integer AS $$
DECLARE
  streak integer := 0;
  check_date date := CURRENT_DATE;
BEGIN
  LOOP
    IF EXISTS (
      SELECT 1 FROM daily_work_logs
      WHERE employee_id = emp_id AND date = check_date
    ) THEN
      streak := streak + 1;
      check_date := check_date - INTERVAL '1 day';
    ELSE
      EXIT;
    END IF;
  END LOOP;
  RETURN streak;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add helpful comments
COMMENT ON TABLE daily_work_logs IS 'Stores daily work activity logs submitted by employees';
COMMENT ON COLUMN daily_work_logs.service IS 'Type of service or work performed';
COMMENT ON COLUMN daily_work_logs.country_set IS 'Array of countries involved in the work';
COMMENT ON COLUMN daily_work_logs.data_collected IS 'Number of data points collected';
COMMENT ON COLUMN daily_work_logs.data_sent IS 'Number of data points sent/submitted';
COMMENT ON COLUMN daily_work_logs.clients_contacted IS 'Total number of clients contacted';
COMMENT ON COLUMN daily_work_logs.positive_clients IS 'Number of clients with positive responses';
COMMENT ON COLUMN daily_work_logs.remarks IS 'Follow-up notes and remarks';
COMMENT ON COLUMN daily_work_logs.work_status IS 'Current work status description';

-- ==========================================
-- SUCCESS! Now verify with these queries:
-- ==========================================
-- SELECT column_name FROM information_schema.columns WHERE table_name = 'leave_balance' ORDER BY ordinal_position;
-- SELECT COUNT(*) FROM notifications;
-- SELECT COUNT(*) FROM daily_work_logs;
-- SELECT tablename, indexname FROM pg_indexes WHERE tablename IN ('leave_balance', 'daily_work_logs');
