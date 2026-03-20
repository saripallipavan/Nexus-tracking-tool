# 🧪 TESTING GUIDE - Nexus Application

**Quick testing checklist to verify all features work correctly**

---

## 🚀 PRIORITY 1: Critical Features (Test These First!)

### 1. Daily Work Log ⭐⭐⭐
**Why:** This was broken and is now fixed

**Test Steps:**
1. Open Nexus application
2. Click "Daily Work Log" in sidebar
3. **Expected:** Page loads, NO yellow warning banner
4. Click "Log Today's Work" button
5. Fill in the form:
   - Service: Select "Marketing journals"
   - Countries: Select 2-3 countries
   - Data Collected: Enter "50"
   - Data Sent: Enter "45"
   - Clients Contacted: Enter "20"
   - Positive Clients: Enter "15"
   - Remarks: Enter test notes
   - Work Status: Enter status
6. Click "Submit Log"
7. **Expected:** Success message, log appears in table
8. Check statistics cards update
9. Try exporting to CSV
10. **Expected:** CSV downloads with your data

**Pass Criteria:** ✅ All steps work without errors

---

### 2. Leave Management ⭐⭐⭐
**Why:** New table created, full workflow needs testing

**Test Steps (Employee View):**
1. Navigate to "My Leave"
2. **Expected:** See leave balance (12 casual, 10 sick, 15 annual)
3. Click "Request Leave"
4. Fill form:
   - Leave Type: Casual
   - Start Date: Tomorrow
   - End Date: Day after tomorrow
   - Reason: "Personal work"
5. Submit
6. **Expected:** Success message, request appears as "Pending"

**Test Steps (Manager View):**
1. Log in as manager/HR/Admin
2. Navigate to "Leave Approvals"
3. **Expected:** See pending leave requests
4. Click "Approve" on a request
5. **Expected:** Status changes to "Approved"
6. Check employee's leave balance decrements

**Pass Criteria:** ✅ Can request, approve, and balance updates

---

### 3. Attendance with Break Tracking ⭐⭐
**Why:** New break time fields added

**Test Steps:**
1. Navigate to "My Attendance"
2. Click "Clock In"
3. **Expected:** Shows clock in time
4. Click "Start Break"
5. **Expected:** Break start time recorded
6. Wait a minute, click "End Break"
7. **Expected:** Break duration calculated
8. Click "Clock Out"
9. **Expected:** Total work hours calculated (minus break)

**Pass Criteria:** ✅ Break tracking works, hours calculated correctly

---

## 📋 PRIORITY 2: Core Features (Test When You Have Time)

### 4. Task Management
- Create new task
- Assign to team member
- Update status
- Add subtasks
- Mark as done
- **Expected:** All CRUD operations work

### 5. Paper Management
- Create new paper
- Add authors
- Track payment status
- Submit to journal
- Update status
- **Expected:** Paper workflow functional

### 6. Author Management
- Add new author
- Edit details
- Approve author
- Link to papers
- **Expected:** Author CRUD works

### 7. Client Management
- Add new client
- Assign to employee
- Update status
- View client list
- Export clients
- **Expected:** CRM operations work

### 8. Employee Management
- View employee list
- Add new employee
- Edit details
- View employee profile
- **Expected:** Employee CRUD works

---

## 🔍 PRIORITY 3: Advanced Features (Optional Testing)

### 9. Performance Reviews
- Create review
- Submit ratings
- View review history
- **Expected:** Reviews work

### 10. Analytics Dashboard
- View statistics
- Check charts
- Export reports
- **Expected:** Data displays correctly

### 11. Calendar View
- View tasks on calendar
- View papers on calendar
- Navigate months
- **Expected:** Calendar renders

### 12. Kanban Board
- View task columns
- Drag and drop tasks
- Update task status
- **Expected:** Kanban functional

---

## 🎯 QUICK SMOKE TEST (5 Minutes)

**Do this test to quickly verify app is working:**

1. **Login** ✅
   - Email/password works
   - Redirects to dashboard

2. **Navigation** ✅
   - All sidebar links clickable
   - Pages load without errors
   - No console errors (F12)

3. **Daily Work Log** ✅
   - Page loads
   - Can submit entry
   - Data saves

4. **Leave Request** ✅
   - Can open form
   - Can submit request
   - Request appears

5. **Attendance** ✅
   - Can clock in
   - Shows today's record
   - Can clock out

**If all 5 pass: Application is working! ✅**

---

## 🐛 TROUBLESHOOTING

### Yellow Warning Banner Appears
**Issue:** "Table does not exist" warning on Daily Work Log

**Fix:**
1. Hard refresh browser (Ctrl+Shift+R)
2. Clear browser cache
3. Log out and back in
4. Check database migration was applied

### Can't Submit Leave Request
**Issue:** Error when submitting leave

**Fix:**
1. Check you have leave balance
2. Verify start date < end date
3. Check you filled all required fields
4. Look at browser console for errors

### TypeScript Errors in IDE
**Issue:** Red squiggly lines everywhere

**Fix:**
1. Restart TypeScript server
2. Restart IDE
3. Run `npm install`
4. Check you're using latest code

### Build Fails
**Issue:** `npm run build` shows errors

**Fix:**
1. Run `npm install` first
2. Delete `node_modules` and reinstall
3. Check no syntax errors in your changes
4. Revert recent changes

---

## ✅ TEST RESULTS TEMPLATE

Copy this and fill it out:

```
NEXUS APPLICATION TEST RESULTS
Date: _____________
Tester: _____________

CRITICAL FEATURES:
[ ] Daily Work Log - PASS / FAIL
[ ] Leave Management - PASS / FAIL
[ ] Attendance Tracking - PASS / FAIL

CORE FEATURES:
[ ] Task Management - PASS / FAIL
[ ] Paper Management - PASS / FAIL
[ ] Author Management - PASS / FAIL
[ ] Client Management - PASS / FAIL
[ ] Employee Management - PASS / FAIL

NOTES:
_________________________________
_________________________________
_________________________________

OVERALL STATUS: PASS / FAIL
```

---

## 📊 EXPECTED BEHAVIOR

### What Should Work ✅
- All navigation links
- All forms submit successfully
- All tables load data
- All export buttons work
- All modals open/close
- All CRUD operations
- All calculations correct
- All validations trigger

### What Might Have Warnings ⚠️
- TypeScript warnings in IDE (118 total)
- Console warnings (non-critical)
- Large bundle size warning

### What Should NOT Happen ❌
- Build failures
- Runtime errors
- Blank pages
- Infinite loading
- Data loss
- Security bypasses

---

## 🎓 TESTING TIPS

### Before Testing
1. Clear browser cache
2. Open dev tools (F12)
3. Watch console for errors
4. Use latest code version

### During Testing
1. Test one feature at a time
2. Document any issues
3. Try edge cases
4. Check different roles
5. Test on different browsers

### After Testing
1. Report any failures
2. Document reproduction steps
3. Check if issue is critical
4. Verify fix if available

---

## 🆘 GETTING HELP

### If Tests Fail
1. Check `APPLICATION_FIX_SUMMARY.md` for known issues
2. Look at browser console for errors
3. Check database tables exist
4. Verify RLS policies active
5. Confirm user has correct role

### If You Find Bugs
1. Note what you were doing
2. Check browser console
3. Try to reproduce
4. Document steps
5. Report with details

---

## ✨ SUCCESS CRITERIA

**Application is WORKING if:**
- ✅ Build succeeds
- ✅ Daily Work Log loads
- ✅ Leave requests submit
- ✅ Attendance tracks time
- ✅ No critical errors in console
- ✅ Data persists after refresh
- ✅ All major features accessible

**You can mark testing COMPLETE when Critical Features pass! 🎉**

---

**Happy Testing! 🧪**
