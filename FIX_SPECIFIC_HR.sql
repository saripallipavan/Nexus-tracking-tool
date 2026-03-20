-- Fix for bindup@nexusglobalpublications.com
-- This user was incorrectly assigned 'Intern'/'Nexus User' due to missing profile data during self-healing.

UPDATE employees
SET 
  role = 'HR',
  name = 'Bindu P' -- Best guess from email, user can update later
WHERE email = 'bindup@nexusglobalpublications.com';
