/*
  # Add Break Time to Attendance

  1. Changes
    - Add `break_start` column to attendance table (time)
    - Add `break_end` column to attendance table (time)
    - Add `break_duration_minutes` column to attendance table (integer)
    - Add `total_work_hours` column to attendance table (decimal)

  2. Notes
    - Break times allow tracking of lunch breaks and other breaks
    - Break duration is calculated in minutes
    - Total work hours = (clock_out - clock_in) - break_duration
    - All existing records will have null break times
*/

-- Add break time columns to attendance table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendance' AND column_name = 'break_start'
  ) THEN
    ALTER TABLE attendance ADD COLUMN break_start time;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendance' AND column_name = 'break_end'
  ) THEN
    ALTER TABLE attendance ADD COLUMN break_end time;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendance' AND column_name = 'break_duration_minutes'
  ) THEN
    ALTER TABLE attendance ADD COLUMN break_duration_minutes integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendance' AND column_name = 'total_work_hours'
  ) THEN
    ALTER TABLE attendance ADD COLUMN total_work_hours decimal(4, 2);
  END IF;
END $$;

-- Create index on date for faster queries
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
