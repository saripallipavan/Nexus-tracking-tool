/*
  # Add Missing Feature Enhancement Tables
  
  ## New Tables
  
  ### 1. task_dependencies - Task dependency management
  ### 2. subtasks - Break down tasks into smaller items
  ### 3. comments - Comments on tasks and papers
  ### 4. activity_log - Complete audit trail
  ### 5. journal_submissions - Track journal submissions
  ### 6. two_factor_auth - 2FA settings
  ### 7. saved_filters - Save search filters
  ### 8. performance_reviews - Employee reviews
  ### 9. leave_balance - Leave management
  
  ## Security
  - RLS enabled on all tables
  - Role-based access policies
*/

-- Create new enums
DO $$ BEGIN
  CREATE TYPE subtask_status AS ENUM ('not_started', 'in_progress', 'done');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE comment_entity_type AS ENUM ('task', 'paper', 'author');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE submission_status AS ENUM ('submitted', 'under_review', 'revision_requested', 'accepted', 'rejected', 'published');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE two_fa_method AS ENUM ('email', 'sms');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE filter_entity_type AS ENUM ('tasks', 'papers', 'authors', 'attendance');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE review_status AS ENUM ('draft', 'submitted', 'completed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Add missing fields to notifications table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notifications' AND column_name = 'sender_id'
  ) THEN
    ALTER TABLE notifications ADD COLUMN sender_id uuid REFERENCES employees(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notifications' AND column_name = 'title'
  ) THEN
    ALTER TABLE notifications ADD COLUMN title text NOT NULL DEFAULT 'Notification';
    ALTER TABLE notifications ALTER COLUMN title DROP DEFAULT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notifications' AND column_name = 'link'
  ) THEN
    ALTER TABLE notifications ADD COLUMN link text;
  END IF;
END $$;

-- 1. Task dependencies table
CREATE TABLE IF NOT EXISTS task_dependencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  depends_on_task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(task_id, depends_on_task_id),
  CHECK (task_id != depends_on_task_id)
);

CREATE INDEX IF NOT EXISTS idx_task_dependencies_task ON task_dependencies(task_id);
CREATE INDEX IF NOT EXISTS idx_task_dependencies_depends_on ON task_dependencies(depends_on_task_id);

-- 2. Subtasks table
CREATE TABLE IF NOT EXISTS subtasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  assigned_to uuid REFERENCES employees(id) ON DELETE SET NULL,
  status subtask_status DEFAULT 'not_started',
  order_index integer DEFAULT 0,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subtasks_parent ON subtasks(parent_task_id, order_index);
CREATE INDEX IF NOT EXISTS idx_subtasks_assigned_to ON subtasks(assigned_to);

-- 3. Comments table
CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type comment_entity_type NOT NULL,
  entity_id uuid NOT NULL,
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  mentions uuid[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_comments_entity ON comments(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_employee ON comments(employee_id);

-- 4. Activity log table
CREATE TABLE IF NOT EXISTS activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  changes jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_log_employee ON activity_log(employee_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_log_entity ON activity_log(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_log_created_at ON activity_log(created_at DESC);

-- 5. Journal submissions table
CREATE TABLE IF NOT EXISTS journal_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  paper_id uuid REFERENCES papers(id) ON DELETE CASCADE NOT NULL,
  journal_name text NOT NULL,
  submission_date date NOT NULL,
  manuscript_id text,
  status submission_status DEFAULT 'submitted',
  reviewer_comments text,
  revision_deadline date,
  decision_date date,
  publication_date date,
  doi text,
  impact_factor numeric(4,2),
  created_by uuid REFERENCES employees(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_journal_submissions_paper ON journal_submissions(paper_id);
CREATE INDEX IF NOT EXISTS idx_journal_submissions_status ON journal_submissions(status);

-- 6. Two-factor authentication table
CREATE TABLE IF NOT EXISTS two_factor_auth (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE UNIQUE NOT NULL,
  enabled boolean DEFAULT false,
  method two_fa_method DEFAULT 'email',
  phone_number text,
  backup_codes text[],
  last_used_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_two_factor_auth_employee ON two_factor_auth(employee_id);

-- 7. Saved filters table
CREATE TABLE IF NOT EXISTS saved_filters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  entity_type filter_entity_type NOT NULL,
  filters jsonb NOT NULL,
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_saved_filters_employee ON saved_filters(employee_id, entity_type);

-- 8. Performance reviews table
CREATE TABLE IF NOT EXISTS performance_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  reviewer_id uuid REFERENCES employees(id) NOT NULL,
  review_period_start date NOT NULL,
  review_period_end date NOT NULL,
  overall_rating integer CHECK (overall_rating >= 1 AND overall_rating <= 5),
  technical_skills integer CHECK (technical_skills >= 1 AND technical_skills <= 5),
  communication integer CHECK (communication >= 1 AND communication <= 5),
  teamwork integer CHECK (teamwork >= 1 AND teamwork <= 5),
  achievements text,
  areas_for_improvement text,
  goals text,
  comments text,
  status review_status DEFAULT 'draft',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_performance_reviews_employee ON performance_reviews(employee_id, review_period_end DESC);
CREATE INDEX IF NOT EXISTS idx_performance_reviews_reviewer ON performance_reviews(reviewer_id);

-- 9. Leave balance table
CREATE TABLE IF NOT EXISTS leave_balance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE UNIQUE NOT NULL,
  casual_leave numeric(4,1) DEFAULT 12,
  sick_leave numeric(4,1) DEFAULT 10,
  annual_leave numeric(4,1) DEFAULT 15,
  used_casual numeric(4,1) DEFAULT 0,
  used_sick numeric(4,1) DEFAULT 0,
  used_annual numeric(4,1) DEFAULT 0,
  year integer DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leave_balance_employee ON leave_balance(employee_id, year);

-- Enable RLS on all new tables
ALTER TABLE task_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE two_factor_auth ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_filters ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_balance ENABLE ROW LEVEL SECURITY;

-- RLS Policies for task_dependencies
CREATE POLICY "Users can view task dependencies"
  ON task_dependencies FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tasks WHERE tasks.id = task_dependencies.task_id
      AND (tasks.assigned_to = auth.uid() OR tasks.assigned_by = auth.uid())
    )
  );

CREATE POLICY "Team Leads and above can manage task dependencies"
  ON task_dependencies FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('Team Lead', 'Manager', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('Team Lead', 'Manager', 'Admin')
    )
  );

-- RLS Policies for subtasks
CREATE POLICY "Users can view subtasks of their tasks"
  ON subtasks FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tasks WHERE tasks.id = subtasks.parent_task_id
      AND (tasks.assigned_to = auth.uid() OR tasks.assigned_by = auth.uid())
    )
    OR assigned_to = auth.uid()
  );

CREATE POLICY "Task assigners can manage subtasks"
  ON subtasks FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tasks WHERE tasks.id = subtasks.parent_task_id
      AND tasks.assigned_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM tasks WHERE tasks.id = subtasks.parent_task_id
      AND tasks.assigned_by = auth.uid()
    )
  );

CREATE POLICY "Subtask assignees can update status"
  ON subtasks FOR UPDATE
  TO authenticated
  USING (assigned_to = auth.uid())
  WITH CHECK (assigned_to = auth.uid());

-- RLS Policies for comments
CREATE POLICY "Users can view comments on their entities"
  ON comments FOR SELECT
  TO authenticated
  USING (
    (entity_type = 'task' AND EXISTS (
      SELECT 1 FROM tasks WHERE tasks.id = comments.entity_id
      AND (tasks.assigned_to = auth.uid() OR tasks.assigned_by = auth.uid())
    ))
    OR (entity_type = 'paper' AND EXISTS (
      SELECT 1 FROM papers WHERE papers.id = comments.entity_id
      AND papers.created_by = auth.uid()
    ))
    OR employee_id = auth.uid()
  );

CREATE POLICY "Users can create comments"
  ON comments FOR INSERT
  TO authenticated
  WITH CHECK (employee_id = auth.uid());

CREATE POLICY "Users can update own comments"
  ON comments FOR UPDATE
  TO authenticated
  USING (employee_id = auth.uid())
  WITH CHECK (employee_id = auth.uid());

CREATE POLICY "Users can delete own comments"
  ON comments FOR DELETE
  TO authenticated
  USING (employee_id = auth.uid());

-- RLS Policies for activity_log
CREATE POLICY "Admins and HR can view all activity logs"
  ON activity_log FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('Admin', 'HR')
    )
  );

CREATE POLICY "Managers can view team activity logs"
  ON activity_log FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees e1
      JOIN employees e2 ON e2.manager_id = e1.id
      WHERE e1.id = auth.uid()
      AND e1.role = 'Manager'
      AND e2.id = activity_log.employee_id
    )
  );

CREATE POLICY "System can insert activity logs"
  ON activity_log FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- RLS Policies for journal_submissions
CREATE POLICY "Users can view submissions for their papers"
  ON journal_submissions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM papers WHERE papers.id = journal_submissions.paper_id
      AND papers.created_by = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('Manager', 'Admin')
    )
  );

CREATE POLICY "Paper creators can manage submissions"
  ON journal_submissions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM papers WHERE papers.id = journal_submissions.paper_id
      AND papers.created_by = auth.uid()
    )
  )
  WITH CHECK (
    created_by = auth.uid()
  );

-- RLS Policies for two_factor_auth
CREATE POLICY "Users can view own 2FA settings"
  ON two_factor_auth FOR SELECT
  TO authenticated
  USING (employee_id = auth.uid());

CREATE POLICY "Users can manage own 2FA settings"
  ON two_factor_auth FOR ALL
  TO authenticated
  USING (employee_id = auth.uid())
  WITH CHECK (employee_id = auth.uid());

-- RLS Policies for saved_filters
CREATE POLICY "Users can manage own saved filters"
  ON saved_filters FOR ALL
  TO authenticated
  USING (employee_id = auth.uid())
  WITH CHECK (employee_id = auth.uid());

-- RLS Policies for performance_reviews
CREATE POLICY "Employees can view own reviews"
  ON performance_reviews FOR SELECT
  TO authenticated
  USING (employee_id = auth.uid() OR reviewer_id = auth.uid());

CREATE POLICY "HR and Managers can view all reviews"
  ON performance_reviews FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('HR', 'Manager', 'Admin')
    )
  );

CREATE POLICY "HR and Managers can manage reviews"
  ON performance_reviews FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('HR', 'Manager', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('HR', 'Manager', 'Admin')
    )
  );

-- RLS Policies for leave_balance
CREATE POLICY "Employees can view own leave balance"
  ON leave_balance FOR SELECT
  TO authenticated
  USING (employee_id = auth.uid());

CREATE POLICY "HR can view all leave balances"
  ON leave_balance FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('HR', 'Admin')
    )
  );

CREATE POLICY "HR can manage leave balances"
  ON leave_balance FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('HR', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = auth.uid()
      AND employees.role IN ('HR', 'Admin')
    )
  );

-- Add updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at
DROP TRIGGER IF EXISTS update_subtasks_updated_at ON subtasks;
CREATE TRIGGER update_subtasks_updated_at BEFORE UPDATE ON subtasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_comments_updated_at ON comments;
CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_journal_submissions_updated_at ON journal_submissions;
CREATE TRIGGER update_journal_submissions_updated_at BEFORE UPDATE ON journal_submissions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_two_factor_auth_updated_at ON two_factor_auth;
CREATE TRIGGER update_two_factor_auth_updated_at BEFORE UPDATE ON two_factor_auth
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_saved_filters_updated_at ON saved_filters;
CREATE TRIGGER update_saved_filters_updated_at BEFORE UPDATE ON saved_filters
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_performance_reviews_updated_at ON performance_reviews;
CREATE TRIGGER update_performance_reviews_updated_at BEFORE UPDATE ON performance_reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_leave_balance_updated_at ON leave_balance;
CREATE TRIGGER update_leave_balance_updated_at BEFORE UPDATE ON leave_balance
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();