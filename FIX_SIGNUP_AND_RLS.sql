-- ===============================================================
-- CRITICAL FIX FOR SIGNUP ERRORS (RLS + Triggers)
-- Run this in Supabase SQL Editor to enable User Signup
-- ===============================================================

-- 1. FIX ROW LEVEL SECURITY (RLS) FOR EMPLOYEES
-- This allows new users to actually insert their own profile row.
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON employees;
DROP POLICY IF EXISTS "Enable read access for all users" ON employees;
DROP POLICY IF EXISTS "Enable update for users based on id" ON employees;

-- Allow users to insert THEIR OWN profile during signup
CREATE POLICY "Enable insert for authenticated users only" ON "public"."employees"
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id);

-- Allow users to view all employees (Directory access)
CREATE POLICY "Enable read access for all users" ON "public"."employees"
FOR SELECT TO authenticated
USING (true);

-- Allow users to update THEIR OWN profile
CREATE POLICY "Enable update for users based on id" ON "public"."employees"
FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);


-- 2. FIX AUDIT LOG TRIGGER (Prevent Crash on Signup)
CREATE OR REPLACE FUNCTION log_activity()
RETURNS TRIGGER AS $$
DECLARE
  curr_user_id uuid;
  entity_id_val text;
BEGIN
  curr_user_id := auth.uid();
  
  -- Handle Signup Case (auth.uid might be null)
  IF curr_user_id IS NULL AND TG_TABLE_NAME = 'employees' AND TG_OP = 'INSERT' THEN
    curr_user_id := NEW.id;
  END IF;

  IF (TG_OP = 'DELETE') THEN
    entity_id_val := OLD.id::text;
  ELSE
    entity_id_val := NEW.id::text;
  END IF;

  -- Safe Insert into Log
  INSERT INTO activity_log (
    employee_id, action, entity_type, entity_id, changes, created_at
  )
  VALUES (
    curr_user_id, TG_OP, TG_TABLE_NAME, entity_id_val, 
    jsonb_build_object('op', TG_OP), now()
  );
  
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- Prevent any logging error from blocking safe signup
  RAISE WARNING 'Audit Log Error: %', SQLERRM;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 3. FIX INTERN ROLES (Reset any Stuck Accounts)
UPDATE employees
SET role = 'Intern'
WHERE role = 'HR' 
  AND email NOT LIKE '%admin%' 
  AND email != 'mathew.tailor@nexusglobalpublications';
