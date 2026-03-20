
-- 1. Create a storage bucket for HR documents if it doesn't exist
INSERT INTO storage.buckets (id, name, public) 
VALUES ('hr_documents', 'hr_documents', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Add policies for the storage bucket (safe to drop if exists to ensure correct permissions)
DROP POLICY IF EXISTS "Public View hr_documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Upload hr_documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Update hr_documents" ON storage.objects;

-- Allow public view (so we can display the image easily, or restrict if strictly private)
-- For this "premium" app, we'll keep it public for simplicity for now, but restrict upload.
CREATE POLICY "Public View hr_documents"
ON storage.objects FOR SELECT
USING (bucket_id = 'hr_documents');

-- Allow authenticated users (HR/Manager/Admin) to upload
CREATE POLICY "Authenticated Upload hr_documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hr_documents');

-- 3. Add new columns to hr_onboarding table
ALTER TABLE public.hr_onboarding
ADD COLUMN IF NOT EXISTS adhar_card_url text,
ADD COLUMN IF NOT EXISTS pan_card_url text,
ADD COLUMN IF NOT EXISTS driving_license_url text,
ADD COLUMN IF NOT EXISTS bank_account_holder_name text;

-- 4. Verify columns exist (just in case they were added partially before)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'hr_onboarding' AND column_name = 'bank_account_holder_name') THEN
        ALTER TABLE public.hr_onboarding ADD COLUMN bank_account_holder_name text;
    END IF;
END $$;
