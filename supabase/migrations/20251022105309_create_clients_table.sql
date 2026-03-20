/*
  # Create Clients Table for CRM Integration

  1. New Tables
    - `clients`
      - `id` (uuid, primary key) - Unique identifier
      - `name` (text) - Client company/person name
      - `email` (text) - Client email address
      - `phone` (text, optional) - Contact phone number
      - `company` (text, optional) - Company name
      - `status` (text) - active, inactive, prospect, lead
      - `industry` (text, optional) - Industry/sector
      - `website` (text, optional) - Client website
      - `address` (text, optional) - Physical address
      - `notes` (text, optional) - Additional notes
      - `notion_id` (text, unique, optional) - Notion page ID for sync
      - `last_synced_at` (timestamptz, optional) - Last Notion sync timestamp
      - `assigned_to` (uuid, foreign key) - Employee managing this client
      - `created_by` (uuid, foreign key) - Employee who created the record
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record update timestamp

  2. Security
    - Enable RLS on `clients` table
    - Policy for authenticated users to view clients they're assigned to or created
    - Policy for Admin/HR/Manager to view all clients
    - Policy for users to create clients
    - Policy for assigned users and Admin/HR/Manager to update clients
    - Policy for Admin to delete clients

  3. Indexes
    - Index on `assigned_to` for faster queries
    - Index on `notion_id` for sync operations
    - Index on `status` for filtering
*/

-- Create clients table
CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text,
  phone text,
  company text,
  status text NOT NULL DEFAULT 'prospect' CHECK (status IN ('active', 'inactive', 'prospect', 'lead')),
  industry text,
  website text,
  address text,
  notes text,
  notion_id text UNIQUE,
  last_synced_at timestamptz,
  assigned_to uuid REFERENCES employees(id) ON DELETE SET NULL,
  created_by uuid REFERENCES employees(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_clients_assigned_to ON clients(assigned_to);
CREATE INDEX IF NOT EXISTS idx_clients_notion_id ON clients(notion_id);
CREATE INDEX IF NOT EXISTS idx_clients_status ON clients(status);
CREATE INDEX IF NOT EXISTS idx_clients_created_by ON clients(created_by);

-- Enable RLS
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- Policy: All authenticated users can view clients they're assigned to or created
CREATE POLICY "Users can view assigned or created clients"
  ON clients
  FOR SELECT
  TO authenticated
  USING (
    assigned_to = auth.uid() 
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('Admin', 'HR', 'Manager')
    )
  );

-- Policy: Authenticated users can create clients
CREATE POLICY "Users can create clients"
  ON clients
  FOR INSERT
  TO authenticated
  WITH CHECK (
    created_by = auth.uid()
  );

-- Policy: Users can update clients they're assigned to, or Admin/HR/Manager can update all
CREATE POLICY "Users can update assigned clients"
  ON clients
  FOR UPDATE
  TO authenticated
  USING (
    assigned_to = auth.uid()
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('Admin', 'HR', 'Manager')
    )
  )
  WITH CHECK (
    assigned_to = auth.uid()
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('Admin', 'HR', 'Manager')
    )
  );

-- Policy: Only Admin can delete clients
CREATE POLICY "Admin can delete clients"
  ON clients
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role = 'Admin'
    )
  );

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_clients_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION update_clients_updated_at();
