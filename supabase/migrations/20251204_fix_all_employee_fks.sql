-- Fix all foreign key constraints to allow employee deletion

-- 1. Make columns nullable where we want to preserve history (ON DELETE SET NULL)
ALTER TABLE papers ALTER COLUMN created_by DROP NOT NULL;
ALTER TABLE tasks ALTER COLUMN assigned_to DROP NOT NULL;
ALTER TABLE tasks ALTER COLUMN assigned_by DROP NOT NULL;
ALTER TABLE performance_reviews ALTER COLUMN reviewer_id DROP NOT NULL;
ALTER TABLE comments ALTER COLUMN employee_id DROP NOT NULL;

-- 2. Update Foreign Keys for 'ON DELETE SET NULL' (History Preservation)

-- Papers
ALTER TABLE papers DROP CONSTRAINT IF EXISTS papers_created_by_fkey;
ALTER TABLE papers ADD CONSTRAINT papers_created_by_fkey FOREIGN KEY (created_by) REFERENCES employees(id) ON DELETE SET NULL;

ALTER TABLE papers DROP CONSTRAINT IF EXISTS papers_approved_by_fkey;
ALTER TABLE papers ADD CONSTRAINT papers_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES employees(id) ON DELETE SET NULL;

-- Tasks
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_assigned_to_fkey;
ALTER TABLE tasks ADD CONSTRAINT tasks_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES employees(id) ON DELETE SET NULL;

ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_assigned_by_fkey;
ALTER TABLE tasks ADD CONSTRAINT tasks_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES employees(id) ON DELETE SET NULL;

ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_approved_by_fkey;
ALTER TABLE tasks ADD CONSTRAINT tasks_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES employees(id) ON DELETE SET NULL;

-- Attendance (Approver only)
ALTER TABLE attendance DROP CONSTRAINT IF EXISTS attendance_approved_by_fkey;
ALTER TABLE attendance ADD CONSTRAINT attendance_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES employees(id) ON DELETE SET NULL;

-- Leave Requests (Approver only)
ALTER TABLE leave_requests DROP CONSTRAINT IF EXISTS leave_requests_approved_by_fkey;
ALTER TABLE leave_requests ADD CONSTRAINT leave_requests_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES employees(id) ON DELETE SET NULL;

-- Performance Reviews (Reviewer only)
ALTER TABLE performance_reviews DROP CONSTRAINT IF EXISTS performance_reviews_reviewer_id_fkey;
ALTER TABLE performance_reviews ADD CONSTRAINT performance_reviews_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES employees(id) ON DELETE SET NULL;

-- Notifications (Sender only)
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_sender_id_fkey;
ALTER TABLE notifications ADD CONSTRAINT notifications_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES employees(id) ON DELETE SET NULL;

-- Clients
ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_assigned_to_fkey;
ALTER TABLE clients ADD CONSTRAINT clients_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES employees(id) ON DELETE SET NULL;

ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_created_by_fkey;
ALTER TABLE clients ADD CONSTRAINT clients_created_by_fkey FOREIGN KEY (created_by) REFERENCES employees(id) ON DELETE SET NULL;

-- Comments
ALTER TABLE comments DROP CONSTRAINT IF EXISTS comments_employee_id_fkey;
ALTER TABLE comments ADD CONSTRAINT comments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;

-- Activity Log
ALTER TABLE activity_log DROP CONSTRAINT IF EXISTS activity_log_employee_id_fkey;
ALTER TABLE activity_log ADD CONSTRAINT activity_log_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;

-- Authors (Approver)
ALTER TABLE authors DROP CONSTRAINT IF EXISTS authors_approved_by_fkey;
ALTER TABLE authors ADD CONSTRAINT authors_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES employees(id) ON DELETE SET NULL;


-- 3. Update Foreign Keys for 'ON DELETE CASCADE' (Strict Dependencies)

-- Attendance (The record belongs to the employee)
ALTER TABLE attendance DROP CONSTRAINT IF EXISTS attendance_employee_id_fkey;
ALTER TABLE attendance ADD CONSTRAINT attendance_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE;

-- Leave Requests
ALTER TABLE leave_requests DROP CONSTRAINT IF EXISTS leave_requests_employee_id_fkey;
ALTER TABLE leave_requests ADD CONSTRAINT leave_requests_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE;

-- Daily Work Logs
ALTER TABLE daily_work_logs DROP CONSTRAINT IF EXISTS daily_work_logs_employee_id_fkey;
ALTER TABLE daily_work_logs ADD CONSTRAINT daily_work_logs_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE;

-- Performance Reviews (The review is FOR the employee)
ALTER TABLE performance_reviews DROP CONSTRAINT IF EXISTS performance_reviews_employee_id_fkey;
ALTER TABLE performance_reviews ADD CONSTRAINT performance_reviews_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE;

-- Notifications (Recipient)
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_recipient_id_fkey;
ALTER TABLE notifications ADD CONSTRAINT notifications_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES employees(id) ON DELETE CASCADE;

-- HR Onboarding
ALTER TABLE hr_onboarding DROP CONSTRAINT IF EXISTS hr_onboarding_employee_id_fkey;
ALTER TABLE hr_onboarding ADD CONSTRAINT hr_onboarding_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE;

-- HR Offboarding
ALTER TABLE hr_offboarding DROP CONSTRAINT IF EXISTS hr_offboarding_employee_id_fkey;
ALTER TABLE hr_offboarding ADD CONSTRAINT hr_offboarding_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE;

-- Leave Balance
ALTER TABLE leave_balance DROP CONSTRAINT IF EXISTS leave_balance_employee_id_fkey;
ALTER TABLE leave_balance ADD CONSTRAINT leave_balance_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE;
