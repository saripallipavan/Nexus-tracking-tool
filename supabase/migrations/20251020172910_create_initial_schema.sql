/*
  # Nexus Employee Tracking & Publication Workflow - Initial Schema

  ## Overview
  Complete database schema for the Nexus application including employee management,
  attendance tracking, task management, paper workflow, author management, HR processes,
  and notifications.

  ## Tables Created

  ### 1. employees
  Core employee information with hierarchical structure
  - id, name, email, phone, department, role, manager_id
  - skills (text array), status (enum)
  - Tracks: Admin, HR, Manager, Team Lead, Employee roles

  ### 2. attendance
  Daily attendance tracking with work mode and leave management
  - employee_id, date, clock_in, clock_out
  - wifi_ssid, ip_address for location verification
  - work_mode (office/wfh), status, leave_type
  - approved_by for leave approvals

  ### 3. tasks
  Task assignment and tracking for papers
  - title, type (long_paper/short_paper), description
  - assigned_to, assigned_by, status, deadline, priority
  - file_url for document storage

  ### 4. authors
  Author database with approval workflow
  - name, email, phone, affiliation, orcid
  - approved_by, notes

  ### 5. papers
  Publication workflow management
  - title, type, subject_area, description
  - status (dynamic), file_url
  - corresponding_author_id, created_by, approved_by

  ### 6. paper_authors
  Many-to-many relationship between papers and authors
  - paper_id, author_id, is_corresponding

  ### 7. statuses
  Dynamic status management (Notion-style)
  - name, color, order_index
  - Customizable workflow stages

  ### 8. hr_onboarding
  Employee onboarding tracking
  - employee_id, joining_date, documents_url
  - probation_end_date, status

  ### 9. hr_offboarding
  Employee exit process management
  - employee_id, exit_date, reassigned_to
  - notes, assets_returned, status

  ### 10. notifications
  System-wide notification management
  - recipient_id, type, message, is_read

  ## Security
  - RLS enabled on all tables
  - Role-based access policies
  - Ownership and hierarchy checks
  - Authenticated-only access patterns

  ## Important Notes
  1. All tables use UUID primary keys
  2. Timestamps track creation and updates
  3. Foreign key constraints ensure data integrity
  4. Enums provide type safety for status fields
  5. RLS policies enforce role-based security
*/

-- Create custom types
CREATE TYPE employee_role AS ENUM ('Admin', 'HR', 'Manager', 'Team Lead', 'Employee');
CREATE TYPE employee_status AS ENUM ('active', 'probation', 'exited');
CREATE TYPE work_mode AS ENUM ('office', 'wfh');
CREATE TYPE attendance_status AS ENUM ('present', 'absent', 'on_leave');
CREATE TYPE leave_type AS ENUM ('casual', 'sick', 'annual', 'wfh');
CREATE TYPE task_type AS ENUM ('long_paper', 'short_paper');
CREATE TYPE task_status AS ENUM ('not_started', 'in_progress', 'under_review', 'done');
CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high');
CREATE TYPE paper_type AS ENUM ('long_paper', 'short_paper');
CREATE TYPE onboarding_status AS ENUM ('in_progress', 'completed');
CREATE TYPE offboarding_status AS ENUM ('pending', 'completed');
CREATE TYPE notification_type AS ENUM ('task', 'attendance', 'paper', 'author', 'hr', 'system');

-- 1. Employees table
CREATE TABLE IF NOT EXISTS employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  phone text,
  department text,
  role employee_role NOT NULL DEFAULT 'Employee',
  manager_id uuid REFERENCES employees(id),
  skills text[] DEFAULT '{}',
  status employee_status NOT NULL DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 2. Attendance table
CREATE TABLE IF NOT EXISTS attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  date date NOT NULL,
  clock_in timestamptz,
  clock_out timestamptz,
  wifi_ssid text,
  ip_address text,
  work_mode work_mode NOT NULL DEFAULT 'office',
  status attendance_status NOT NULL DEFAULT 'present',
  leave_type leave_type,
  approved_by uuid REFERENCES employees(id),
  created_at timestamptz DEFAULT now(),
  UNIQUE(employee_id, date)
);

-- 3. Statuses table (for dynamic paper statuses)
CREATE TABLE IF NOT EXISTS statuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  color text NOT NULL DEFAULT '#6366f1',
  order_index integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES employees(id),
  created_at timestamptz DEFAULT now()
);

-- Insert default statuses
INSERT INTO statuses (name, color, order_index) VALUES
  ('Draft', '#94a3b8', 1),
  ('Under Review', '#f59e0b', 2),
  ('Revisions Needed', '#ef4444', 3),
  ('Approved', '#10b981', 4),
  ('Published', '#8b5cf6', 5)
ON CONFLICT (name) DO NOTHING;

-- 4. Authors table
CREATE TABLE IF NOT EXISTS authors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  phone text,
  affiliation text,
  orcid text UNIQUE,
  notes text,
  approved_by uuid REFERENCES employees(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 5. Papers table
CREATE TABLE IF NOT EXISTS papers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  type paper_type NOT NULL,
  subject_area text,
  description text,
  status_id uuid REFERENCES statuses(id),
  file_url text,
  corresponding_author_id uuid REFERENCES authors(id),
  created_by uuid NOT NULL REFERENCES employees(id),
  approved_by uuid REFERENCES employees(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 6. Paper authors junction table
CREATE TABLE IF NOT EXISTS paper_authors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  paper_id uuid NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES authors(id) ON DELETE CASCADE,
  is_corresponding boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  UNIQUE(paper_id, author_id)
);

-- 7. Tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  type task_type NOT NULL,
  description text,
  assigned_to uuid NOT NULL REFERENCES employees(id),
  assigned_by uuid NOT NULL REFERENCES employees(id),
  status task_status NOT NULL DEFAULT 'not_started',
  deadline timestamptz,
  priority task_priority NOT NULL DEFAULT 'medium',
  file_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 8. HR Onboarding table
CREATE TABLE IF NOT EXISTS hr_onboarding (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  joining_date date NOT NULL,
  documents_url text,
  probation_end_date date,
  status onboarding_status NOT NULL DEFAULT 'in_progress',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 9. HR Offboarding table
CREATE TABLE IF NOT EXISTS hr_offboarding (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  exit_date date NOT NULL,
  reassigned_to uuid REFERENCES employees(id),
  notes text,
  assets_returned boolean DEFAULT false,
  status offboarding_status NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 10. Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  message text NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_employees_manager ON employees(manager_id);
CREATE INDEX IF NOT EXISTS idx_employees_role ON employees(role);
CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status);
CREATE INDEX IF NOT EXISTS idx_attendance_employee_date ON attendance(employee_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_by ON tasks(assigned_by);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_papers_created_by ON papers(created_by);
CREATE INDEX IF NOT EXISTS idx_papers_status ON papers(status_id);
CREATE INDEX IF NOT EXISTS idx_paper_authors_paper ON paper_authors(paper_id);
CREATE INDEX IF NOT EXISTS idx_paper_authors_author ON paper_authors(author_id);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_id, is_read);

-- Enable Row Level Security
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE paper_authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE hr_onboarding ENABLE ROW LEVEL SECURITY;
ALTER TABLE hr_offboarding ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for employees table
CREATE POLICY "Employees can view all active employees"
  ON employees FOR SELECT
  TO authenticated
  USING (status != 'exited' OR id IN (
    SELECT id FROM employees WHERE id = auth.uid()
  ));

CREATE POLICY "HR and Admin can insert employees"
  ON employees FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  );

CREATE POLICY "HR and Admin can update employees"
  ON employees FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  );

-- RLS Policies for attendance table
CREATE POLICY "Employees can view own attendance"
  ON attendance FOR SELECT
  TO authenticated
  USING (
    employee_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Manager', 'Team Lead', 'Admin')
    )
  );

CREATE POLICY "Employees can insert own attendance"
  ON attendance FOR INSERT
  TO authenticated
  WITH CHECK (employee_id = auth.uid());

CREATE POLICY "Employees can update own attendance"
  ON attendance FOR UPDATE
  TO authenticated
  USING (employee_id = auth.uid())
  WITH CHECK (employee_id = auth.uid());

CREATE POLICY "Managers can approve attendance"
  ON attendance FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Manager', 'Team Lead', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Manager', 'Team Lead', 'Admin')
    )
  );

-- RLS Policies for tasks table
CREATE POLICY "Employees can view assigned or created tasks"
  ON tasks FOR SELECT
  TO authenticated
  USING (
    assigned_to = auth.uid()
    OR assigned_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Manager', 'Admin')
    )
  );

CREATE POLICY "Managers and Team Leads can insert tasks"
  ON tasks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Team Lead', 'Manager', 'Admin')
    )
  );

CREATE POLICY "Assigned employees can update task status"
  ON tasks FOR UPDATE
  TO authenticated
  USING (assigned_to = auth.uid() OR assigned_by = auth.uid())
  WITH CHECK (assigned_to = auth.uid() OR assigned_by = auth.uid());

-- RLS Policies for authors table
CREATE POLICY "Authenticated users can view approved authors"
  ON authors FOR SELECT
  TO authenticated
  USING (approved_by IS NOT NULL OR created_at > now() - interval '7 days');

CREATE POLICY "Employees can insert authors"
  ON authors FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Managers and HR can update authors"
  ON authors FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Manager', 'HR', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Manager', 'HR', 'Admin')
    )
  );

-- RLS Policies for papers table
CREATE POLICY "Employees can view papers"
  ON papers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Employees can insert papers"
  ON papers FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Creators and Managers can update papers"
  ON papers FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Manager', 'Admin')
    )
  )
  WITH CHECK (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('Manager', 'Admin')
    )
  );

-- RLS Policies for paper_authors table
CREATE POLICY "Users can view paper authors"
  ON paper_authors FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Paper creators can manage paper authors"
  ON paper_authors FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM papers
      WHERE papers.id = paper_id
      AND papers.created_by = auth.uid()
    )
  );

CREATE POLICY "Paper creators can update paper authors"
  ON paper_authors FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM papers
      WHERE papers.id = paper_id
      AND papers.created_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM papers
      WHERE papers.id = paper_id
      AND papers.created_by = auth.uid()
    )
  );

CREATE POLICY "Paper creators can delete paper authors"
  ON paper_authors FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM papers
      WHERE papers.id = paper_id
      AND papers.created_by = auth.uid()
    )
  );

-- RLS Policies for statuses table
CREATE POLICY "All users can view statuses"
  ON statuses FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage statuses"
  ON statuses FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Admin'
    )
  );

CREATE POLICY "Admins can update statuses"
  ON statuses FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role = 'Admin'
    )
  );

-- RLS Policies for hr_onboarding table
CREATE POLICY "HR can view all onboarding"
  ON hr_onboarding FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  );

CREATE POLICY "HR can manage onboarding"
  ON hr_onboarding FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  );

CREATE POLICY "HR can update onboarding"
  ON hr_onboarding FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  );

-- RLS Policies for hr_offboarding table
CREATE POLICY "HR can view all offboarding"
  ON hr_offboarding FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  );

CREATE POLICY "HR can manage offboarding"
  ON hr_offboarding FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  );

CREATE POLICY "HR can update offboarding"
  ON hr_offboarding FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE id = auth.uid()
      AND role IN ('HR', 'Admin')
    )
  );

-- RLS Policies for notifications table
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (recipient_id = auth.uid());

CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

CREATE POLICY "Users can delete own notifications"
  ON notifications FOR DELETE
  TO authenticated
  USING (recipient_id = auth.uid());

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON employees
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_authors_updated_at BEFORE UPDATE ON authors
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_papers_updated_at BEFORE UPDATE ON papers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_hr_onboarding_updated_at BEFORE UPDATE ON hr_onboarding
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_hr_offboarding_updated_at BEFORE UPDATE ON hr_offboarding
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();