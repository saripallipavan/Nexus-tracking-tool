
-- Add new columns to hr_onboarding table for documents and bank details
ALTER TABLE public.hr_onboarding
ADD COLUMN IF NOT EXISTS adhar_number text,
ADD COLUMN IF NOT EXISTS pan_number text,
ADD COLUMN IF NOT EXISTS driving_license text,
ADD COLUMN IF NOT EXISTS bank_name text,
ADD COLUMN IF NOT EXISTS bank_account_no text,
ADD COLUMN IF NOT EXISTS ifsc_code text;

-- Optional: You can drop the documents_url column if you really want to clean up, 
-- but usually safer to keep it or just ignore it in the UI.
-- ALTER TABLE public.hr_onboarding DROP COLUMN IF EXISTS documents_url;
