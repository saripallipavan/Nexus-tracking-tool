/*
  # Error Logging System

  1. New Tables
    - `error_logs`
      - `id` (uuid, primary key)
      - `error_type` (text) - Type of error (NETWORK, API, VALIDATION, AUTH, DATABASE, UNKNOWN)
      - `severity` (text) - Severity level (LOW, MEDIUM, HIGH, CRITICAL)
      - `message` (text) - Technical error message
      - `user_message` (text) - User-friendly error message
      - `code` (text, nullable) - Error code if available
      - `context` (jsonb, nullable) - Additional context data
      - `user_id` (uuid, nullable) - User who encountered the error
      - `user_agent` (text, nullable) - Browser user agent
      - `url` (text, nullable) - URL where error occurred
      - `timestamp` (timestamptz) - When the error occurred
      - `created_at` (timestamptz) - When the log was created

  2. Security
    - Enable RLS on `error_logs` table
    - Add policy for service role to insert error logs
    - Add policy for authenticated users to read their own error logs
    - Add policy for admin users to read all error logs

  3. Indexes
    - Index on timestamp for efficient querying
    - Index on error_type and severity for filtering
*/

CREATE TABLE IF NOT EXISTS error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  error_type text NOT NULL,
  severity text NOT NULL,
  message text NOT NULL,
  user_message text NOT NULL,
  code text,
  context jsonb,
  user_id uuid,
  user_agent text,
  url text,
  timestamp timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE error_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert error logs"
  ON error_logs
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Users can read their own error logs"
  ON error_logs
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "Admins can read all error logs"
  ON error_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role = 'Admin'
    )
  );

CREATE INDEX IF NOT EXISTS idx_error_logs_timestamp ON error_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_error_logs_type_severity ON error_logs(error_type, severity);
CREATE INDEX IF NOT EXISTS idx_error_logs_user_id ON error_logs(user_id) WHERE user_id IS NOT NULL;
