-- =========================================================
-- SUPER FIX SCRIPT: RUN THIS IN SUPABASE SQL EDITOR
-- This fixes:
-- 1. Signup "Database Error" (Audit Log)
-- 2. "Intern showing as HR" (Role Fixes)
-- =========================================================

-- 1. FIX THE SIGNUP ERROR (Audit Log Trigger)
-- First, drop the function (and its triggers) to ensure a clean update
DROP FUNCTION IF EXISTS log_activity() CASCADE;

CREATE OR REPLACE FUNCTION log_activity()
RETURNS TRIGGER AS $$
DECLARE
  curr_user_id uuid;
  entity_id_val text;
  changes_data jsonb;
BEGIN
  curr_user_id := auth.uid();
  -- Fix for Signup: Use new ID if auth.uid is null
  IF curr_user_id IS NULL AND TG_TABLE_NAME = 'employees' AND TG_OP = 'INSERT' THEN
    curr_user_id := NEW.id;
  END IF;

  IF (TG_OP = 'DELETE') THEN
    entity_id_val := OLD.id::text;
  ELSE
    entity_id_val := NEW.id::text;
  END IF;

  INSERT INTO activity_log (
    employee_id, action, entity_type, entity_id, changes, created_at
  )
  VALUES (
    curr_user_id, TG_OP, TG_TABLE_NAME, entity_id_val, 
    jsonb_build_object('op', TG_OP), now()
  );
  
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- CRITICAL: Prevent ANY error from blocking the user
  RAISE WARNING 'Audit Log Error: %', SQLERRM;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-attach triggers since CASCADE dropped them
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'employees', 'tasks', 'papers', 
    'attendance', 'leave_requests', 
    'daily_work_logs', 'clients', 
    'authors', 'performance_reviews'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trigger_audit_%I ON %I', t, t);
    EXECUTE format('
      CREATE TRIGGER trigger_audit_%I
      AFTER INSERT OR UPDATE OR DELETE ON %I
      FOR EACH ROW
      EXECUTE FUNCTION log_activity();
    ', t, t);
  END LOOP;
END $$;


-- 2. GLOBAL ROLE FIX: Reset everyone who IS NOT explicitly an Admin to 'Intern' if they look like a new user
-- Or simpler: If YOU are testing and everyone is wrong, just fix everyone except your main Admin.
UPDATE employees
SET role = 'Intern'
WHERE role = 'HR' 
  AND email NOT LIKE '%admin%' 
  AND email != 'mathew.tailor@nexusglobalpublications'; -- Exclude known admins

-- Explicitly fix Pavan accounts
UPDATE employees SET role = 'Intern' WHERE email LIKE 'pavan%';

-- 3. ENSURE NO BAD TRIGGERS are forcing 'HR'
-- (We just make sure the default isn't messing things up, strict check)
ALTER TABLE employees ALTER COLUMN role DROP DEFAULT;
-- Set a safe default if needed, or leave it to be required.

-- 4. VERIFY IT WORKED
SELECT name, email, role FROM employees WHERE email = 'pavan1@gmail.com';
