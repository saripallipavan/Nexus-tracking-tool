-- ==========================================
-- CRITICAL: RUN THIS IN SUPABASE SQL EDITOR
-- ==========================================
-- This migration implements a FULL SYSTEM AUDIT
-- ensuring every action (pipe) is logged.
-- ==========================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Ensure `activity_log` table exists with correct schema
CREATE TABLE IF NOT EXISTS activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  changes jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS for security
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- Allow Admins/HR to view all logs
DROP POLICY IF EXISTS "Admins and HR can view all logs" ON activity_log;
CREATE POLICY "Admins and HR can view all logs"
  ON activity_log FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Admin', 'HR')
    )
  );

-- Allow system to insert logs (Authenticated users trigger this via functions)
DROP POLICY IF EXISTS "System can insert logs" ON activity_log;
CREATE POLICY "System can insert logs"
  ON activity_log FOR INSERT
  TO authenticated
  WITH CHECK (true);


-- 2. Create the Generic Audit Trigger Function
CREATE OR REPLACE FUNCTION log_activity()
RETURNS TRIGGER AS $$
DECLARE
  curr_user_id uuid;
  entity_id_val text;
  old_data jsonb;
  new_data jsonb;
  changes_data jsonb;
BEGIN
  -- Get current user (if triggered by Supabase API)
  curr_user_id := auth.uid();

  -- Fallback: If signing up, the auth.uid() might be null, but we are inserting into employees.
  -- Only do this if we are inserting into employees table.
  IF curr_user_id IS NULL AND TG_TABLE_NAME = 'employees' AND TG_OP = 'INSERT' THEN
    curr_user_id := NEW.id;
  END IF;
  
  -- Determine Entity ID
  IF (TG_OP = 'DELETE') THEN
    entity_id_val := OLD.id::text;
    old_data := to_jsonb(OLD);
    new_data := null;
  ELSE
    entity_id_val := NEW.id::text;
    old_data := CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE null END;
    new_data := to_jsonb(NEW);
  END IF;

  -- Construct Changes JSON (Simple diff or full snapshot)
  changes_data := jsonb_build_object(
    'operation', TG_OP,
    'old', old_data,
    'new', new_data
  );

  -- Insert Log
  INSERT INTO activity_log (
    employee_id,
    action,
    entity_type,
    entity_id,
    changes,
    created_at
  )
  VALUES (
    curr_user_id,
    TG_OP,
    TG_TABLE_NAME,
    entity_id_val,
    changes_data,
    now()
  );
  
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- Catch any error in logging to prevent stopping the main transaction
  RAISE WARNING 'Audit Log Error: %', SQLERRM;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


-- 3. Apply Triggers to Critical Tables "Pipes"
--    This ensures AUTOMATIC auditing of everything.

-- Helper macro-like execution block
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'employees', 
    'tasks', 
    'papers', 
    'attendance', 
    'leave_requests', 
    'daily_work_logs', 
    'clients', 
    'authors',
    'performance_reviews'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    -- Drop existing trigger if exists to avoid duplication
    EXECUTE format('DROP TRIGGER IF EXISTS trigger_audit_%I ON %I', t, t);
    
    -- Create Trigger
    EXECUTE format('
      CREATE TRIGGER trigger_audit_%I
      AFTER INSERT OR UPDATE OR DELETE ON %I
      FOR EACH ROW
      EXECUTE FUNCTION log_activity();
    ', t, t);
  END LOOP;
END $$;

-- 4. Manual Verification Query
-- SELECT * FROM activity_log ORDER BY created_at DESC LIMIT 5;
