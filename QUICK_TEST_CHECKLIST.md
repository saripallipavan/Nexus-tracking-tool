# Quick Leave Management Test Checklist

**Quick Reference** - Essential tests only
**Time Required**: 15-20 minutes

---

## 🔴 BEFORE YOU START

### Step 1: Apply Migration (CRITICAL)
```
1. Open Supabase Dashboard
2. Go to SQL Editor
3. Copy SQL from MIGRATION_INSTRUCTIONS.md
4. Run it
5. Verify success ✓
```

### Step 2: Start App
```bash
npm run dev
```

---

## ✅ CRITICAL TESTS (Must Pass)

### 1. Balance Display
- [ ] Login as any user
- [ ] Go to Leave Management
- [ ] See 3 cards: Casual (12), Sick (10), Annual (15)
- [ ] Progress bars are blue, red, green
- [ ] Shows "X / Y days" format

**PASS if**: All balances show correctly ✓

---

### 2. Create Leave Request
- [ ] Click "Request Leave"
- [ ] Select "Casual Leave"
- [ ] Pick dates (2 days)
- [ ] Type reason
- [ ] Click Submit
- [ ] See success message
- [ ] Request appears in table

**PASS if**: Request created successfully ✓

---

### 3. Approve Leave
- [ ] Login as Manager/HR/Admin
- [ ] See the pending request
- [ ] Click green ✓ button
- [ ] See "Leave request approved"
- [ ] Status changes to green "approved"
- [ ] Balance updates (shows 10/12 now)

**PASS if**: Approval works and balance updates ✓

---

### 4. Real-time Update
- [ ] Open app in 2 browser tabs
- [ ] Tab 1: Employee creates request
- [ ] Tab 2: Manager sees it appear (no refresh)
- [ ] Tab 2: Manager approves
- [ ] Tab 1: Sees status change (no refresh)

**PASS if**: Both tabs update automatically ✓

---

### 5. Export Data
- [ ] Click "Export" button (top right)
- [ ] Select "Export as CSV"
- [ ] File downloads
- [ ] Open in Excel/Numbers
- [ ] All data present and readable

**PASS if**: CSV exports correctly ✓

---

## 🟡 OPTIONAL TESTS (Nice to Have)

### 6. Reject Leave
- [ ] Manager clicks red ✗ on request
- [ ] Status changes to "rejected"
- [ ] Balance does NOT change

**PASS if**: Rejection works ✓

---

### 7. Validation
- [ ] Try requesting 20 days (more than available)
- [ ] See error: "Not enough balance"

**PASS if**: Validation prevents over-request ✓

---

### 8. Email Notification (if configured)
- [ ] Approve a leave request
- [ ] Check employee's email
- [ ] Receive approval email
- [ ] Email looks professional

**PASS if**: Email received ✓

---

## ⚠️ COMMON ISSUES & FIXES

### Issue: Balances show "0 / NaN"
**Cause**: Migration not applied
**Fix**: Run migration SQL in Supabase dashboard

### Issue: No requests appear
**Cause**: Database empty or RLS blocking
**Fix**: Create a test request, check employee role

### Issue: Real-time not working
**Cause**: Realtime not enabled
**Fix**: Enable replication in Supabase → Database → Replication

### Issue: Export button not visible
**Cause**: No data to export
**Fix**: Create some leave requests first

### Issue: Can't approve requests
**Cause**: Wrong user role
**Fix**: Login as Manager, HR, or Admin

---

## 🎯 SUCCESS CRITERIA

**Minimum to PASS**:
- ✓ Tests 1-3 pass (Balance, Create, Approve)
- ✓ No console errors
- ✓ UI looks correct

**Ideal PASS**:
- ✓ All 5 critical tests pass
- ✓ Real-time works
- ✓ Export works
- ✓ No issues found

---

## 📊 QUICK RESULTS

Date: ___________
Tester: ___________

| Test | Pass | Fail | Notes |
|------|------|------|-------|
| 1. Balance Display | ☐ | ☐ | |
| 2. Create Request | ☐ | ☐ | |
| 3. Approve Leave | ☐ | ☐ | |
| 4. Real-time | ☐ | ☐ | |
| 5. Export | ☐ | ☐ | |

**Overall**: ☐ PASS  ☐ FAIL

**Ready for Production**: ☐ YES  ☐ NO

---

## 🚀 NEXT STEPS

If all tests pass:
1. ✓ Mark as production-ready
2. ✓ Deploy to production
3. ✓ Train users
4. ✓ Monitor for issues

If tests fail:
1. Check LEAVE_MANAGEMENT_TEST_PLAN.md for detailed tests
2. Review FIXES_IMPLEMENTED.md for troubleshooting
3. Verify migration was applied
4. Check console for errors

---

**Time to Complete**: 15-20 minutes
**Difficulty**: Easy
**Prerequisites**: Migration applied

---

*Quick reference for LEAVE_MANAGEMENT_TEST_PLAN.md*
*Last Updated: November 25, 2024*
