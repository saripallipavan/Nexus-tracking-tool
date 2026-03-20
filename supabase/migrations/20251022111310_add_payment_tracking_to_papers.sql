/*
  # Add Payment Tracking to Papers

  1. Changes
    - Add `payment_status` column to papers table (pending, paid, failed)
    - Add `payment_amount` column to papers table (decimal)
    - Add `payment_date` column to papers table (timestamptz)
    - Add `payment_method` column to papers table (text)
    - Add `payment_notes` column to papers table (text)

  2. Indexes
    - Add index on `payment_status` for filtering

  3. Notes
    - Payment tracking for both long and short papers
    - Default status is 'pending'
    - All existing papers will default to 'pending' payment status
*/

-- Add payment tracking columns to papers table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'papers' AND column_name = 'payment_status'
  ) THEN
    ALTER TABLE papers ADD COLUMN payment_status text DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'papers' AND column_name = 'payment_amount'
  ) THEN
    ALTER TABLE papers ADD COLUMN payment_amount decimal(10, 2);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'papers' AND column_name = 'payment_date'
  ) THEN
    ALTER TABLE papers ADD COLUMN payment_date timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'papers' AND column_name = 'payment_method'
  ) THEN
    ALTER TABLE papers ADD COLUMN payment_method text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'papers' AND column_name = 'payment_notes'
  ) THEN
    ALTER TABLE papers ADD COLUMN payment_notes text;
  END IF;
END $$;

-- Create index on payment_status for filtering
CREATE INDEX IF NOT EXISTS idx_papers_payment_status ON papers(payment_status);
