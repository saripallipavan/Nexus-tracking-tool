-- ====================================================================
-- FIX ROLE ASSIGNMENT TRIGGER
-- Run this in Supabase SQL Editor.
-- ====================================================================

-- 1. Create or Replace the handle_new_user function
-- This function runs automatically whenever a new user signs up via Supabase Auth.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  metadata_role text;
  metadata_name text;
BEGIN
  -- Extract role and name from the user metadata sent by the client
  metadata_role := NEW.raw_user_meta_data->>'role';
  metadata_name := NEW.raw_user_meta_data->>'full_name';

  -- Insert into public.employees
  -- 1. Use metadata_role if present.
  -- 2. If metadata_role is NULL/Empty, fallback to 'Intern' (or whatever default you prefer).
  INSERT INTO public.employees (id, email, name, role, status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(metadata_name, 'New User'), -- Default name if missing
    COALESCE(metadata_role, 'Intern'),   -- CRITICAL: Use metadata role, default to Intern only if missing
    'active'
  )
  ON CONFLICT (id) DO UPDATE
  SET 
    -- If row exists (e.g. from race condition), update it to ensure correct role/name
    role = EXCLUDED.role,
    name = EXCLUDED.name,
    email = EXCLUDED.email;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Ensure the trigger is actually attached (just in case)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. OPTIONAL: Fix any recently created users who might be stuck as Interns wrongly?
-- (We can't guess who is wrong, so we leave existing data alone, but this ensures FUTURE signups work).
