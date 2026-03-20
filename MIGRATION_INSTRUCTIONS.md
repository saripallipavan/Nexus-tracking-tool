# Database Migration Instructions

## Apply Leave Balance Schema Fix

**Status**: Ready to Apply
**Priority**: CRITICAL
**Estimated Time**: 2 minutes

---

## Step-by-Step Instructions

### 1. Open Supabase Dashboard

1. Go to your Supabase project: https://app.supabase.com
2. Select your project
3. Navigate to **SQL Editor** from the left sidebar

---

### 2. Run Migration SQL

Copy and paste the following SQL into the SQL Editor:

```sql
/*
  # Fix Leave Balance Schema

  This migration fixes the column naming mismatch between
  database and frontend code for the leave_balance table.
*/

-- Step 1: Rename columns to match frontend expectations
ALTER TABLE leave_balance
  RENAME COLUMN casual_leave TO casual_leave_total;

ALTER TABLE leave_balance
  RENAME COLUMN sick_leave TO sick_leave_total;

ALTER TABLE leave_balance
  RENAME COLUMN annual_leave TO annual_leave_total;

ALTER TABLE leave_balance
  RENAME COLUMN used_casual TO casual_leave_used;

ALTER TABLE leave_balance
  RENAME COLUMN used_sick TO sick_leave_used;

ALTER TABLE leave_balance
  RENAME COLUMN used_annual TO annual_leave_used;

-- Step 2: Fix unique constraint to prevent duplicate records per year
ALTER TABLE leave_balance
  DROP CONSTRAINT IF EXISTS leave_balance_employee_id_key;

ALTER TABLE leave_balance
  ADD CONSTRAINT leave_balance_employee_year_unique
  UNIQUE(employee_id, year);

-- Step 3: Add performance index
CREATE INDEX IF NOT EXISTS idx_leave_balance_year
  ON leave_balance(year);

-- Step 4: Add documentation
COMMENT ON TABLE leave_balance IS 'Stores annual leave balance for each employee per year';
COMMENT ON COLUMN leave_balance.casual_leave_total IS 'Total casual leave days allocated for the year';
COMMENT ON COLUMN leave_balance.casual_leave_used IS 'Number of casual leave days used';
COMMENT ON COLUMN leave_balance.sick_leave_total IS 'Total sick leave days allocated for the year';
COMMENT ON COLUMN leave_balance.sick_leave_used IS 'Number of sick leave days used';
COMMENT ON COLUMN leave_balance.annual_leave_total IS 'Total annual leave days allocated for the year';
COMMENT ON COLUMN leave_balance.annual_leave_used IS 'Number of annual leave days used';
```

---

### 3. Execute the Migration

1. Click **RUN** button (or press Ctrl+Enter / Cmd+Enter)
2. Wait for confirmation message
3. Check for "Success" status

---

### 4. Verify Migration

Run this verification query:

```sql
-- Verify column names are correct
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'leave_balance'
ORDER BY ordinal_position;
```

**Expected columns**:
- ✓ casual_leave_total (numeric)
- ✓ casual_leave_used (numeric)
- ✓ sick_leave_total (numeric)
- ✓ sick_leave_used (numeric)
- ✓ annual_leave_total (numeric)
- ✓ annual_leave_used (numeric)

---

### 5. Check Constraints

```sql
-- Verify unique constraint
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'leave_balance';
```

**Expected**:
- ✓ leave_balance_employee_year_unique (UNIQUE)

---

## What This Migration Does

### Column Renames
```
OLD NAME              →  NEW NAME
--------------------------------
casual_leave          →  casual_leave_total
sick_leave            →  sick_leave_total
annual_leave          →  annual_leave_total
used_casual           →  casual_leave_used
used_sick             →  sick_leave_used
used_annual           →  annual_leave_used
```

### Why This Matters
- Frontend code expects `_total` and `_used` suffixes
- Without this fix, leave balances won't load
- Leave requests will fail

### Constraint Fix
- **Before**: One record per employee (any year)
- **After**: One record per employee PER YEAR
- Prevents duplicate balance records

---

## Troubleshooting

### If Migration Fails

**Error: "column already exists"**
- Migration already applied, you're good!

**Error: "column does not exist"**
- Check table name spelling
- Verify you're in correct database

**Error: "constraint already exists"**
- Constraint already added, safe to continue

### Rollback (if needed)

If you need to undo:

```sql
-- Rename back (only if needed)
ALTER TABLE leave_balance
  RENAME COLUMN casual_leave_total TO casual_leave;

ALTER TABLE leave_balance
  RENAME COLUMN sick_leave_total TO sick_leave;

-- ... (repeat for other columns)
```

---

## After Migration

### Enable Realtime (Optional)

1. Go to **Database** → **Replication**
2. Find `leave_requests` table
3. Toggle **ON** for replication
4. Click **Save**

This enables real-time updates for leave requests.

---

## Testing Checklist

After applying migration:

- [ ] Login to application
- [ ] Go to Leave Management
- [ ] Check leave balance displays correctly
- [ ] Create a leave request
- [ ] (As manager) Approve a leave request
- [ ] Verify balance updates
- [ ] Test export functionality
- [ ] Check realtime updates (open in 2 tabs)

---

## Support

If you encounter issues:

1. Check the SQL Editor error message
2. Verify table exists: `SELECT * FROM leave_balance LIMIT 1;`
3. Check current columns: `\d leave_balance` (in psql)
4. Review the FIXES_IMPLEMENTED.md for details

---

## Success Indicators

✓ Migration runs without errors
✓ All 6 columns renamed successfully
✓ Unique constraint added
✓ Index created
✓ Leave Management page loads
✓ Balances display correctly

---

**Estimated Time**: 2-3 minutes
**Risk Level**: Low (reversible)
**Impact**: Critical fix for leave management

---

*Created: November 25, 2024*
*Last Updated: November 25, 2024*
