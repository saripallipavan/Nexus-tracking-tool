-- POLICY UPDATE: Grant Employee Access to Clients and Authors

-- This script updates the database permissions to allow users with the 'Employee' role
-- to Create, Update, and Delete clients and authors.

-- 1. Enable RLS on tables (safety check)
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.authors ENABLE ROW LEVEL SECURITY;

-- 2. Create/Update Policies for Customers (Clients) table
-- We use DO blocks to avoid errors if policies already exist, or we can just drop and recreate.
-- For simplicity in the dashboard SQL editor, we will try to create new specific policies.
-- Note: Supabase policies are additive (OR logic), so adding this won't break existing Admin access.

DROP POLICY IF EXISTS "Employees can manage clients" ON public.clients;

CREATE POLICY "Employees can manage clients" 
ON public.clients
FOR ALL 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE employees.id = auth.uid() 
    AND employees.role IN ('Admin', 'Manager', 'HR', 'Team Lead', 'Employee')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE employees.id = auth.uid() 
    AND employees.role IN ('Admin', 'Manager', 'HR', 'Team Lead', 'Employee')
  )
);

-- 3. Create/Update Policies for Authors table
DROP POLICY IF EXISTS "Employees can manage authors" ON public.authors;

CREATE POLICY "Employees can manage authors" 
ON public.authors
FOR ALL 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE employees.id = auth.uid() 
    AND employees.role IN ('Admin', 'Manager', 'HR', 'Team Lead', 'Employee')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE employees.id = auth.uid() 
    AND employees.role IN ('Admin', 'Manager', 'HR', 'Team Lead', 'Employee')
  )
);

-- Instructions:
-- 1. Copy the content of this file.
-- 2. Go to your Supabase Dashboard -> SQL Editor.
-- 3. Paste the SQL and run it.
