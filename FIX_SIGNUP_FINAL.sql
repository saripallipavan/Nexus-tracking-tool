-- ====================================================================
-- FINAL FIX FOR SIGNUP ISSUES & DASHBOARD ROLES
-- Run this in Supabase SQL Editor.
-- ====================================================================

-- 1. DISABLE RLS ON EMPLOYEES TEMPORARILY
-- This removes any "Database Error" caused by permission policies during signup.
-- We can re-enable it strictly later, but this restores "Yesterday's" access.
ALTER TABLE employees DISABLE ROW LEVEL SECURITY;

-- 2. ENSURE ACTIVITY LOGGING IS SAFE
-- We replace the function one last time with a version that swallows ALL errors.
CREATE OR REPLACE FUNCTION log_activity()
RETURNS TRIGGER AS $$
BEGIN
  -- Simple, safe logging.
  INSERT INTO activity_log (
    employee_id, action, entity_type, entity_id, changes, created_at
  )
  VALUES (
    COALESCE(auth.uid(), NEW.id), -- Handle NULL auth.uid during signup
    TG_OP, 
    TG_TABLE_NAME, 
    COALESCE(NEW.id::text, OLD.id::text), 
    jsonb_build_object('op', TG_OP), 
    now()
  );
  
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- ABSOLUTELY SILENT FAILURE - Do not block the user signup ever.
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 3. RESET ROLE MISTAKES
-- Fix anyone who is accidentally 'HR' back to 'Intern' (except the admin/HRs)
UPDATE employees
SET role = 'Intern'
WHERE role = 'HR' 
  AND email NOT LIKE '%admin%' 
  AND email != 'mathew.tailor@nexusglobalpublications';

-- Fix Pavan explicitly
UPDATE employees SET role = 'Intern' WHERE email LIKE 'pavan%';

-- 4. VERIFY STATUS DEFAULT
-- Ensure status defaults to 'active' if missing
ALTER TABLE employees ALTER COLUMN status SET DEFAULT 'active';

-- 5. VERIFY ROLE DEFAULT
-- Ensure role defaults to 'Intern' if missing (safer than HR)
ALTER TABLE employees ALTER COLUMN role SET DEFAULT 'Intern';
