-- Enable RLS on clients
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read clients
CREATE POLICY "Allow authenticated read clients" ON clients
  FOR SELECT USING (auth.role() = 'authenticated');

-- Allow all authenticated users to insert clients
CREATE POLICY "Allow authenticated insert clients" ON clients
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow users to update clients (you might want to restrict this to creator or admin, but for now open it up)
CREATE POLICY "Allow authenticated update clients" ON clients
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Enable RLS on authors
ALTER TABLE authors ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read authors
CREATE POLICY "Allow authenticated read authors" ON authors
  FOR SELECT USING (auth.role() = 'authenticated');

-- Allow all authenticated users to insert authors
CREATE POLICY "Allow authenticated insert authors" ON authors
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow users to update authors
CREATE POLICY "Allow authenticated update authors" ON authors
  FOR UPDATE USING (auth.role() = 'authenticated');
