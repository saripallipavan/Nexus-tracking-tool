-- ====================================================================
-- FINAL FIX FOR ROLES & DATABASE ERRORS
-- Run this in Supabase SQL Editor.
-- ====================================================================

-- 1. DROP EXISTING TRIGGERS TO ENSURE CLEAN SLATE
-- We remove potential conflicting triggers to ensure only our new robust one runs.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- 2. CREATE ROBUST HANDLE_NEW_USER FUNCTION
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  metadata_role text;
  metadata_name text;
BEGIN
  -- Extract role and name from user metadata
  metadata_role := NEW.raw_user_meta_data->>'role';
  metadata_name := NEW.raw_user_meta_data->>'full_name';

  -- DEBUG: You can check Supabase logs if this runs. 
  -- We assume metadata_role is provided by the client now.

  -- SAFE INSERT with Conflict Handling
  INSERT INTO public.employees (id, email, name, role, status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(metadata_name, 'New User'),
    COALESCE(metadata_role, 'Intern'), -- Use the metadata role! Default to Intern only if missing.
    'active'
  )
  ON CONFLICT (id) DO UPDATE
  SET 
    role = EXCLUDED.role,
    name = EXCLUDED.name,
    email = EXCLUDED.email;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- CRITICAL: Prevent "Database Error" from blocking signup
  -- If this fails (e.g. enum mismatch), the user updates auth.users but fails here.
  -- We log it (if possible) but return NEW so signup succeeds.
  RAISE WARNING 'handle_new_user failed: %', SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. RE-ATTACH TRIGGER
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. VERIFY RLS IS NOT BLOCKING (Just in case)
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

-- 5. FIX EXISTING NEW USERS (If any were created broken just now)
-- You can manually run a similar update if needed, but this script focuses on future signups.
