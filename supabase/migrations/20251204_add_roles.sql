-- Add new roles to the EmployeeRole enum
ALTER TYPE employee_role ADD VALUE IF NOT EXISTS 'Freelancer';
ALTER TYPE employee_role ADD VALUE IF NOT EXISTS 'Intern';
