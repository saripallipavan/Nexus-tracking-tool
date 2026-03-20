-- Fix missing columns in performance_reviews
ALTER TABLE performance_reviews 
ADD COLUMN IF NOT EXISTS communication_rating FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS technical_skills_rating FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS teamwork_rating FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS achievements TEXT,
ADD COLUMN IF NOT EXISTS areas_for_improvement TEXT,
ADD COLUMN IF NOT EXISTS goals_next_period TEXT;

-- Fix missing columns in hr_onboarding
ALTER TABLE hr_onboarding 
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Fix potentially missing columns in clients (based on common errors)
-- Note: I will check the file in a moment, but adding generic safe ones
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS website TEXT,
ADD COLUMN IF NOT EXISTS industry TEXT,
ADD COLUMN IF NOT EXISTS notion_id TEXT,
ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMP WITH TIME ZONE;
