# Leave Management Test Plan

**Version**: 1.0
**Date**: November 25, 2024
**Status**: Ready for Testing

---

## Pre-requisites

### ✅ Completed
- [x] Database migration SQL created
- [x] Frontend code fixed
- [x] Real-time subscriptions added
- [x] Export functionality integrated
- [x] Email notifications implemented

### ⚠️ Required Before Testing
- [ ] Apply database migration (see MIGRATION_INSTRUCTIONS.md)
- [ ] Enable realtime on `leave_requests` table (optional)
- [ ] Setup Resend API key for emails (optional)

---

## Test Environment Setup

### 1. Start Development Server

```bash
cd /tmp/cc-agent/58947487/project
npm run dev
```

Expected: Server starts at http://localhost:5173

### 2. Login Credentials

You'll need accounts with different roles:

**Employee Account** (can request leave)
- For testing leave request creation

**Manager/HR Account** (can approve leave)
- For testing leave approval/rejection

**Admin Account** (full access)
- For testing all features

---

## Test Suite 1: Leave Balance Display

### Test 1.1: View Leave Balance (Employee)
**Priority**: CRITICAL

**Steps**:
1. Login as Employee
2. Navigate to Leave Management
3. Observe the balance cards

**Expected Results**:
- ✓ Three cards visible: Casual, Sick, Annual
- ✓ Each shows: Available / Total days
- ✓ Progress bar shows used percentage
- ✓ Progress bar color: blue, red, green
- ✓ Default balances: 12, 10, 15 days

**Example Display**:
```
Casual Leave        Sick Leave         Annual Leave
12 / 12 days       10 / 10 days       15 / 15 days
[----]             [----]             [----]
0 days used        0 days used        0 days used
```

**Pass Criteria**: All balances display correctly with proper colors

---

### Test 1.2: Balance After First Use
**Priority**: HIGH

**Steps**:
1. Create and approve a 2-day casual leave
2. Check balance updates

**Expected Results**:
- ✓ Casual Leave shows: 10 / 12 days
- ✓ Progress bar fills to ~17%
- ✓ Shows "2 days used"
- ✓ Other balances unchanged

**Pass Criteria**: Balance updates immediately after approval

---

## Test Suite 2: Leave Request Creation

### Test 2.1: Create Valid Leave Request
**Priority**: CRITICAL

**Steps**:
1. Click "Request Leave" button
2. Select leave type: "Casual Leave (12 available)"
3. Set Start Date: Tomorrow's date
4. Set End Date: 2 days later
5. Enter Reason: "Personal matter"
6. Click "Submit Request"

**Expected Results**:
- ✓ Modal shows available days in dropdown
- ✓ Days counter shows "Total days: 2"
- ✓ Success toast: "Leave request submitted successfully"
- ✓ Modal closes
- ✓ Request appears in table with status "pending"
- ✓ Shows correct dates, days, reason

**Pass Criteria**: Request created and visible in table

---

### Test 2.2: Validation - Insufficient Balance
**Priority**: HIGH

**Steps**:
1. Try to request 20 days casual leave (more than available)
2. Submit

**Expected Results**:
- ✓ Error toast: "Not enough casual leave balance"
- ✓ Request not created
- ✓ Modal stays open

**Pass Criteria**: Validation prevents over-requesting

---

### Test 2.3: Validation - End Date Before Start Date
**Priority**: MEDIUM

**Steps**:
1. Set Start Date: December 10
2. Set End Date: December 5
3. Submit

**Expected Results**:
- ✓ Error toast: "End date must be after start date"
- ✓ Request not created

**Pass Criteria**: Date validation works

---

### Test 2.4: Validation - Empty Fields
**Priority**: MEDIUM

**Steps**:
1. Open modal
2. Leave reason empty
3. Submit

**Expected Results**:
- ✓ Error toast: "Please fill in all fields"
- ✓ Request not created

**Pass Criteria**: Required field validation works

---

## Test Suite 3: Leave Approval Workflow

### Test 3.1: Approve Leave Request (Manager)
**Priority**: CRITICAL

**Steps**:
1. Logout, login as Manager/HR/Admin
2. Navigate to Leave Management
3. Find pending request
4. Click green checkmark (Approve)

**Expected Results**:
- ✓ Success toast: "Leave request approved"
- ✓ Status changes to "approved" (green badge)
- ✓ Shows "By [Manager Name]"
- ✓ Approve/Reject buttons disappear
- ✓ Employee's balance updates automatically

**Pass Criteria**: Approval works and balance updates

---

### Test 3.2: Reject Leave Request (Manager)
**Priority**: HIGH

**Steps**:
1. As Manager, find another pending request
2. Click red X (Reject)

**Expected Results**:
- ✓ Success toast: "Leave request rejected"
- ✓ Status changes to "rejected" (red badge)
- ✓ Shows "By [Manager Name]"
- ✓ Balance does NOT update
- ✓ Approve/Reject buttons disappear

**Pass Criteria**: Rejection works without affecting balance

---

### Test 3.3: Manager Sees All Requests
**Priority**: MEDIUM

**Steps**:
1. Create requests from different employees
2. Login as Manager

**Expected Results**:
- ✓ Manager sees requests from all team members
- ✓ Table shows employee name and role
- ✓ Can approve/reject any request

**Pass Criteria**: Manager has full visibility

---

### Test 3.4: Employee Sees Only Own Requests
**Priority**: MEDIUM

**Steps**:
1. Login as Employee
2. Check Leave Management table

**Expected Results**:
- ✓ Only shows own requests
- ✓ No employee name column (not needed)
- ✓ Cannot see other employees' requests
- ✓ No approve/reject buttons

**Pass Criteria**: Employee sees only their data

---

## Test Suite 4: Real-time Updates

### Test 4.1: Real-time Request Creation
**Priority**: HIGH

**Setup**: Open two browser windows
- Window 1: Employee (requests leave)
- Window 2: Manager (views requests)

**Steps**:
1. In Window 1: Create leave request
2. Observe Window 2

**Expected Results**:
- ✓ New request appears in Window 2 automatically
- ✓ No page refresh needed
- ✓ Appears within 2-3 seconds

**Pass Criteria**: Real-time subscription works

---

### Test 4.2: Real-time Approval
**Priority**: HIGH

**Setup**: Same two windows

**Steps**:
1. In Window 2 (Manager): Approve request
2. Observe Window 1 (Employee)

**Expected Results**:
- ✓ Status updates to "approved" in Window 1
- ✓ Balance updates automatically
- ✓ No page refresh needed

**Pass Criteria**: Bi-directional real-time works

---

## Test Suite 5: Export Functionality

### Test 5.1: Export to CSV
**Priority**: MEDIUM

**Steps**:
1. Ensure there are several leave requests
2. Click "Export" button
3. Select "Export as CSV"

**Expected Results**:
- ✓ File downloads: "leave-requests.csv"
- ✓ Opens in Excel/spreadsheet app
- ✓ Contains all visible requests
- ✓ Columns: employee, type, start_date, end_date, days, status, reason
- ✓ Data properly formatted

**Pass Criteria**: CSV exports correctly and is readable

---

### Test 5.2: Export to JSON
**Priority**: LOW

**Steps**:
1. Click "Export" → "Export as JSON"

**Expected Results**:
- ✓ File downloads: "leave-requests.json"
- ✓ Valid JSON format
- ✓ Contains all request data
- ✓ Properly structured

**Pass Criteria**: JSON is valid and complete

---

### Test 5.3: Export to HTML
**Priority**: LOW

**Steps**:
1. Click "Export" → "Export as HTML"

**Expected Results**:
- ✓ File downloads: "leave-requests.html"
- ✓ Opens in browser
- ✓ Styled table with headers
- ✓ Shows "Leave Requests" title
- ✓ Shows generation date
- ✓ Printable format

**Pass Criteria**: HTML is styled and complete

---

### Test 5.4: Print
**Priority**: LOW

**Steps**:
1. Click "Export" → "Print"

**Expected Results**:
- ✓ Print preview opens in new window
- ✓ Shows formatted table
- ✓ Has "Print" and "Close" buttons
- ✓ Print button triggers print dialog

**Pass Criteria**: Print preview works

---

## Test Suite 6: Email Notifications

**Note**: Requires Resend API key setup

### Test 6.1: Approval Email
**Priority**: MEDIUM

**Steps**:
1. Ensure email service is configured
2. Create leave request
3. Approve it as Manager
4. Check employee's email

**Expected Results**:
- ✓ Email received within 1 minute
- ✓ Subject: "Leave Request Approved: Casual Leave"
- ✓ Green header with ✓ icon
- ✓ Shows all leave details
- ✓ Professional formatting
- ✓ Responsive design

**Pass Criteria**: Email delivered and well-formatted

---

### Test 6.2: Rejection Email
**Priority**: MEDIUM

**Steps**:
1. Create leave request
2. Reject it as Manager
3. Check employee's email

**Expected Results**:
- ✓ Email received
- ✓ Subject: "Leave Request Rejected: Casual Leave"
- ✓ Red header with ✗ icon
- ✓ Shows details and reason
- ✓ Professional tone

**Pass Criteria**: Rejection email sent correctly

---

### Test 6.3: Email Not Sent if Service Down
**Priority**: LOW

**Steps**:
1. Approve leave without email configured

**Expected Results**:
- ✓ Approval still works
- ✓ No error shown to user
- ✓ Console shows: "Failed to send email"
- ✓ Balance updates normally

**Pass Criteria**: System degrades gracefully

---

## Test Suite 7: Edge Cases

### Test 7.1: Multiple Year Balances
**Priority**: MEDIUM

**Steps**:
1. Check current year balance
2. Manually change system date to next year
3. Access Leave Management

**Expected Results**:
- ✓ New balance record created for new year
- ✓ Previous year's data preserved
- ✓ Fresh balance allocation

**Pass Criteria**: Year transition works

---

### Test 7.2: Concurrent Approvals
**Priority**: LOW

**Steps**:
1. Create one request
2. Have two managers try to approve simultaneously

**Expected Results**:
- ✓ Only one approval succeeds
- ✓ Second manager sees already approved
- ✓ Balance only updated once

**Pass Criteria**: No duplicate processing

---

### Test 7.3: Delete User with Requests
**Priority**: LOW

**Steps**:
1. Create leave requests
2. Delete the employee

**Expected Results**:
- ✓ Requests are deleted (CASCADE)
- ✓ No orphaned records
- ✓ No errors in application

**Pass Criteria**: Cascade deletion works

---

## Test Suite 8: Performance

### Test 8.1: Load Time
**Priority**: MEDIUM

**Steps**:
1. Navigate to Leave Management
2. Measure load time

**Expected Results**:
- ✓ Page loads < 1 second
- ✓ No lag when typing
- ✓ Smooth animations

**Pass Criteria**: Acceptable performance

---

### Test 8.2: Large Dataset
**Priority**: LOW

**Steps**:
1. Create 100+ leave requests
2. Navigate to Leave Management

**Expected Results**:
- ✓ Table renders
- ✓ Export works
- ✓ Filtering works
- ✓ No browser freeze

**Pass Criteria**: Handles large datasets

---

## Test Suite 9: UI/UX

### Test 9.1: Mobile Responsive
**Priority**: MEDIUM

**Steps**:
1. Open on mobile device or resize browser
2. Test all features

**Expected Results**:
- ✓ Layout adjusts properly
- ✓ Buttons accessible
- ✓ Table scrolls horizontally
- ✓ Modal fits screen

**Pass Criteria**: Mobile usable

---

### Test 9.2: Color Accessibility
**Priority**: LOW

**Steps**:
1. Check progress bar colors
2. Check status badges

**Expected Results**:
- ✓ Blue, Red, Green clearly distinguishable
- ✓ Text readable on all backgrounds
- ✓ Sufficient contrast ratios

**Pass Criteria**: Colors accessible

---

## Test Results Template

```
Test ID: [e.g., 1.1]
Test Name: [e.g., View Leave Balance]
Date Tested: [date]
Tester: [name]
Result: [PASS / FAIL / SKIP]
Notes: [any observations]
Screenshots: [if applicable]
```

---

## Critical Path Tests

Must pass before deployment:
1. ✅ Test 1.1 - View Leave Balance
2. ✅ Test 2.1 - Create Valid Request
3. ✅ Test 3.1 - Approve Request
4. ✅ Test 3.2 - Reject Request
5. ✅ Test 4.1 - Real-time Updates
6. ✅ Test 5.1 - Export CSV

---

## Known Issues

None currently - all fixes implemented!

---

## Sign-off

- [ ] All Critical tests passed
- [ ] All High priority tests passed
- [ ] Export functionality verified
- [ ] Real-time updates working
- [ ] Email system tested (optional)
- [ ] Ready for production

**Tester**: ___________________
**Date**: ___________________
**Signature**: ___________________

---

*Created: November 25, 2024*
*Version: 1.0*
*Status: Ready for Execution*
