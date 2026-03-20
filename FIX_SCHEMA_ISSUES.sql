-- Comprehensive Schema Fixes

-- 1. Performance Reviews missing columns
ALTER TABLE performance_reviews 
ADD COLUMN IF NOT EXISTS communication_rating FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS technical_skills_rating FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS teamwork_rating FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS achievements TEXT,
ADD COLUMN IF NOT EXISTS areas_for_improvement TEXT,
ADD COLUMN IF NOT EXISTS goals_next_period TEXT;

-- 2. HR Onboarding missing columns
ALTER TABLE hr_onboarding 
ADD COLUMN IF NOT EXISTS notes TEXT,
ADD COLUMN IF NOT EXISTS adhar_card_url TEXT,
ADD COLUMN IF NOT EXISTS pan_card_url TEXT,
ADD COLUMN IF NOT EXISTS driving_license_url TEXT,
ADD COLUMN IF NOT EXISTS adhar_number TEXT,
ADD COLUMN IF NOT EXISTS pan_number TEXT,
ADD COLUMN IF NOT EXISTS driving_license TEXT;

-- 3. Clients missing columns
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS website TEXT,
ADD COLUMN IF NOT EXISTS industry TEXT,
ADD COLUMN IF NOT EXISTS notion_id TEXT,
ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMP WITH TIME ZONE;
-- Ensure notes exists in clients too
ALTER TABLE clients 
ADD COLUMN IF NOT EXISTS notes TEXT;

-- 4. Authors (if used) missing columns
-- based on ClientManagement.tsx usage
ALTER TABLE authors
ADD COLUMN IF NOT EXISTS notes TEXT;

-- 5. Make Performance Review dates nullable (if not already)
ALTER TABLE performance_reviews
ALTER COLUMN review_period_start DROP NOT NULL,
ALTER COLUMN review_period_end DROP NOT NULL;
