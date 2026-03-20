# Daily Work Log - Quick Setup

## ⚠️ Important: Database Migration Required

The Daily Work Log page will show a yellow warning banner until you run the database migration.

---

## 🚀 Quick Setup (3 Minutes)

### Step 1: Open Migration File
1. Open the file: `APPLY_THIS_MIGRATION.sql`
2. Press `Ctrl+A` (Windows/Linux) or `Cmd+A` (Mac) to select all
3. Press `Ctrl+C` (Windows/Linux) or `Cmd+C` (Mac) to copy

### Step 2: Run in Supabase
1. Go to: https://app.supabase.com
2. Select your project
3. Click **"SQL Editor"** in the left sidebar
4. Click **"New query"**
5. Press `Ctrl+V` (Windows/Linux) or `Cmd+V` (Mac) to paste
6. Click **"RUN"** button (bottom right)
7. Wait for "Success" message (should take 5-10 seconds)

### Step 3: Verify
1. Go back to your Nexus app
2. Click **"Daily Work Log"** in the sidebar
3. Refresh the page if the yellow banner is still showing
4. Yellow banner should be gone!
5. You should see the statistics cards and table
6. Click **"Log Today's Work"** to start using it!

---

## ✅ What the Migration Does

The migration (Part 5 in the SQL file) creates:

1. **Table**: `daily_work_logs`
   - Stores all your daily work entries
   - 13 columns matching your spreadsheet

2. **Security**: RLS Policies
   - Employees can only see their own logs
   - Managers can see all team logs
   - Secure and compliant

3. **Performance**: Indexes
   - Fast queries on date and employee
   - Optimized for large datasets

4. **Helper Function**: `get_work_log_streak`
   - Calculates your consecutive days logged
   - Powers the streak counter

---

## 🔍 Troubleshooting

### Problem: Yellow banner still shows after migration
**Solution:**
1. Hard refresh the page: `Ctrl+Shift+R` (Windows/Linux) or `Cmd+Shift+R` (Mac)
2. Clear browser cache
3. Close and reopen the app

### Problem: Migration fails with "relation already exists"
**Solution:**
- This is fine! It means the table already exists
- The migration is safe to run multiple times
- The banner should go away on refresh

### Problem: Migration fails with permission error
**Solution:**
- Make sure you're logged into the correct Supabase project
- Check you have admin/owner access to the project
- Contact your Supabase project admin

### Problem: Can't find SQL Editor in Supabase
**Solution:**
1. Look in the left sidebar
2. It's under the "SQL Editor" menu item
3. If not visible, you may need project admin access

---

## 📊 After Setup

Once the migration is complete, you can:

### ✅ Log Your Work
1. Click "Daily Work Log" in sidebar
2. Click "Log Today's Work"
3. Fill in the form
4. Submit!

### ✅ View Statistics
- Streak counter (consecutive days)
- Total logs this month
- Average data collected
- Success rate

### ✅ View History
- See last 30 days in table
- Edit any of your logs
- Export to CSV/Excel

### ✅ Manager Features (if you're a Manager/HR/Admin)
- View all team members' logs
- Export team reports
- Monitor team productivity

---

## 🎯 Quick Reference

### The SQL File
**Location**: `APPLY_THIS_MIGRATION.sql`
**Size**: ~350 lines
**What to run**: ALL of it (including Part 5)
**Safe to rerun**: Yes

### The Component
**Location**: `src/components/DailyWorkLog.tsx`
**Status**: ✅ Ready to use
**Build Status**: ✅ Success

### The Documentation
**User Guide**: `DAILY_WORK_LOG_GUIDE.md` (complete instructions)
**Technical**: `DAILY_WORK_LOG_COMPLETE.md` (implementation details)
**Setup**: `DAILY_WORK_LOG_SETUP.md` (this file)

---

## 💡 Why the Yellow Banner?

The yellow banner appears when the component tries to query the `daily_work_logs` table but it doesn't exist yet. This is normal and expected before running the migration.

**After Migration:**
- Table exists ✅
- Banner disappears ✅
- Feature works perfectly ✅

---

## 🎉 That's It!

Once you run the migration, the Daily Work Log feature is 100% ready to use!

**Total Setup Time**: 3 minutes
**Difficulty**: Easy
**Required Access**: Supabase project admin

---

## 📞 Need Help?

1. **Read**: `DAILY_WORK_LOG_GUIDE.md` for complete usage instructions
2. **Check**: Console for error messages (F12 in browser)
3. **Ask**: Your manager or IT support
4. **Verify**: Migration ran successfully in Supabase SQL Editor

---

**Status**: The code is ready, just needs database setup! 🚀
