-- Update foreign key constraint on statuses table to allow employee deletion
ALTER TABLE statuses
DROP CONSTRAINT IF EXISTS statuses_created_by_fkey;

ALTER TABLE statuses
ADD CONSTRAINT statuses_created_by_fkey
FOREIGN KEY (created_by)
REFERENCES employees(id)
ON DELETE SET NULL;
