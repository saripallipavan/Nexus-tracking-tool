-- Add missing columns to hr_onboarding table
ALTER TABLE hr_onboarding 
ADD COLUMN IF NOT EXISTS adhar_card_url TEXT,
ADD COLUMN IF NOT EXISTS pan_card_url TEXT,
ADD COLUMN IF NOT EXISTS driving_license_url TEXT,
ADD COLUMN IF NOT EXISTS adhar_number TEXT,
ADD COLUMN IF NOT EXISTS pan_number TEXT,
ADD COLUMN IF NOT EXISTS driving_license TEXT,
ADD COLUMN IF NOT EXISTS bank_name TEXT,
ADD COLUMN IF NOT EXISTS bank_account_no TEXT,
ADD COLUMN IF NOT EXISTS bank_account_holder_name TEXT,
ADD COLUMN IF NOT EXISTS ifsc_code TEXT;

-- Ensure storage policies exist for hr_documents bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('hr_documents', 'hr_documents', true) 
ON CONFLICT (id) DO NOTHING;

-- Policy to allow authenticated users to upload to hr_documents
CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hr_documents');

-- Policy to allow public read access
CREATE POLICY "Allow public read access"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'hr_documents');
