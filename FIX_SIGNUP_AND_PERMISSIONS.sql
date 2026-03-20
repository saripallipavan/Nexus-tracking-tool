-- ====================================================================
-- FINAL FIX FOR SIGNUP, PERMISSIONS & ROLE ASSIGNMENT
-- Run this in Supabase SQL Editor.
-- ====================================================================

-- 1. FIX TABLE PERMISSIONS (RLS)
-- We explicitly allow users to view their own data and creating valid policies.
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

-- Drop generic/conflicting policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.employees;
DROP POLICY IF EXISTS "Users can update own profile" ON public.employees;
DROP POLICY IF EXISTS "Enable read access for all authenticated users" ON public.employees;
DROP POLICY IF EXISTS "Enable insert for all authenticated users" ON public.employees;

-- Create permissive policies for Signup & Dashboard Access
-- A. Allow any authenticated user to READ any employee profile (safest for "Profile Not Found", prevents visibility blocking)
CREATE POLICY "Enable read access for all authenticated users"
  ON public.employees FOR SELECT
  TO authenticated
  USING (true);

-- B. Allow users to UPDATE their own profile
CREATE POLICY "Users can update own profile"
  ON public.employees FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- C. Allow users to INSERT their own profile (Fallback for client-side inserts if trigger fails)
CREATE POLICY "Enable insert for authenticated users"
  ON public.employees FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);


-- 2. ROBUST USER CREATION TRIGGER
-- We ensure the role is captured correctly from metadata, handling potential Enum issues.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  metadata_role text;
  metadata_name text;
  final_role text;
BEGIN
  -- Extract valid metadata
  metadata_role := NEW.raw_user_meta_data->>'role';
  metadata_name := NEW.raw_user_meta_data->>'full_name';

  -- Normalize Role (Ensure it's one of the valid Enum values, or default to Intern)
  -- This prevents "invalid input value for enum" errors.
  IF metadata_role IN ('Admin', 'HR', 'Manager', 'Team Lead', 'Employee', 'Intern') THEN
    final_role := metadata_role;
  ELSE
    final_role := 'Intern';
  END IF;

  -- Insert the new user into employees table
  INSERT INTO public.employees (id, email, name, role, status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(metadata_name, 'New User'),
    final_role::public.employee_role, -- Explicitly cast to custom type if exists, else it usually works as text if matching
    'active'
  )
  ON CONFLICT (id) DO UPDATE
  SET 
    -- If race condition, update with correct role/name
    role = EXCLUDED.role,
    name = EXCLUDED.name,
    email = EXCLUDED.email;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Fallback: If direct cast fails (maybe type doesn't exist), try inserting as plain text or default
  -- We try one more time without the explicit cast syntax if the above failed
  BEGIN
    INSERT INTO public.employees (id, email, name, role, status)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(metadata_name, 'New User'),
      'Intern', -- Safe fallback
      'active'
    )
    ON CONFLICT (id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    -- Final safety: Log warning, do not block signup
    RAISE WARNING 'handle_new_user completely failed: %', SQLERRM;
  END;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Re-attach trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. CLEAN UP (Just in case)
-- Ensure 'pavan' or recent signups are unlocked if they were stuck.
-- Only if they exist in auth.users but not in employees (rare, but possible with "Profile Not Found")
INSERT INTO public.employees (id, email, name, role, status)
SELECT 
  id, 
  email, 
  COALESCE(raw_user_meta_data->>'full_name', 'Recovered User'), 
  'Intern', 
  'active'
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.employees)
ON CONFLICT DO NOTHING;
