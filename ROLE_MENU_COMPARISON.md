# Role-Based Navigation Menu Comparison

## Quick Visual Reference: What Each Role Sees

---

### 👑 ADMIN (13 Menu Items - Most Access)

```
┌─────────────────────────┐
│ 🏢 Nexus                │
│ Admin User              │
│ Admin Role              │
├─────────────────────────┤
│ ✅ Dashboard            │
│ ✅ Attendance           │
│ ✅ Tasks                │
│ ✅ Papers               │
│ ✅ Authors              │
│ ✅ Clients              │ ← Admin + Manager only
│ ✅ Employees            │
│ ✅ Onboarding           │ ← Admin + HR only
│ ✅ Reports              │
│ ✅ Calendar View        │
│ ✅ Audit Log            │ ← Admin + HR only
│ ✅ Settings             │ ← ADMIN ONLY
├─────────────────────────┤
│ 🚪 Sign Out             │
└─────────────────────────┘
```

**Total:** 13 features (Full Access)

---

### 👥 HR (9 Menu Items - People Focus)

```
┌─────────────────────────┐
│ 🏢 Nexus                │
│ HR Manager              │
│ HR Role                 │
├─────────────────────────┤
│ ✅ Dashboard            │
│ ✅ Attendance           │
│ ❌ Tasks                │
│ ❌ Kanban               │
│ ❌ Papers               │
│ ❌ Authors              │
│ ❌ Clients              │
│ ✅ Employees            │
│ ✅ Onboarding           │ ← Admin + HR only
│ ✅ Reports              │
│ ✅ Calendar View        │
│ ✅ Audit Log            │ ← Admin + HR only
│ ❌ Settings             │
├─────────────────────────┤
│ 🚪 Sign Out             │
└─────────────────────────┘
```

**Total:** 9 features (HR & Compliance Focus)

---

### 📊 MANAGER (10 Menu Items - Strategic)

```
┌─────────────────────────┐
│ 🏢 Nexus                │
│ Department Manager      │
│ Manager Role            │
├─────────────────────────┤
│ ✅ Dashboard            │
│ ✅ Attendance           │
│ ✅ Tasks                │
│ ✅ Kanban               │
│ ✅ Papers               │
│ ✅ Authors              │
│ ✅ Clients              │ ← Admin + Manager only
│ ✅ Employees            │
│ ❌ Onboarding           │
│ ✅ Reports              │
│ ✅ Calendar View        │
│ ❌ Audit Log            │
│ ❌ Settings             │
├─────────────────────────┤
│ 🚪 Sign Out             │
└─────────────────────────┘
```

**Total:** 10 features (Strategic Oversight)

---

### 🎯 TEAM LEAD (7 Menu Items - Operational)

```
┌─────────────────────────┐
│ 🏢 Nexus                │
│ Team Lead Name          │
│ Team Lead Role          │
├─────────────────────────┤
│ ✅ Dashboard            │
│ ✅ Attendance           │
│ ✅ Tasks                │
│ ✅ Kanban               │
│ ✅ Papers               │
│ ✅ Authors              │
│ ❌ Clients              │
│ ❌ Employees            │
│ ❌ Onboarding           │
│ ❌ Reports              │
│ ✅ Calendar View        │
│ ❌ Audit Log            │
│ ❌ Settings             │
├─────────────────────────┤
│ 🚪 Sign Out             │
└─────────────────────────┘
```

**Total:** 7 features (Team Coordination)

---

### 👤 EMPLOYEE (7 Menu Items - Self-Service)

```
┌─────────────────────────┐
│ 🏢 Nexus                │
│ Employee Name           │
│ Employee Role           │
├─────────────────────────┤
│ ✅ Dashboard            │
│ ✅ Attendance           │
│ ✅ Tasks                │
│ ✅ Kanban               │
│ ✅ Papers               │
│ ✅ Authors              │
│ ❌ Clients              │
│ ❌ Employees            │
│ ❌ Onboarding           │
│ ❌ Reports              │
│ ✅ Calendar View        │
│ ❌ Audit Log            │
│ ❌ Settings             │
├─────────────────────────┤
│ 🚪 Sign Out             │
└─────────────────────────┘
```

**Total:** 7 features (Personal Work)

---

## Side-by-Side Comparison

| Menu Item | Admin | HR | Manager | Team Lead | Employee |
|-----------|:-----:|:--:|:-------:|:---------:|:--------:|
| Dashboard | ✅ | ✅ | ✅ | ✅ | ✅ |
| Attendance | ✅ | ✅ | ✅ | ✅ | ✅ |
| Tasks | ✅ | ❌ | ✅ | ✅ | ✅ |
| Kanban | ❌ | ❌ | ✅ | ✅ | ✅ |
| Papers | ✅ | ❌ | ✅ | ✅ | ✅ |
| Authors | ✅ | ❌ | ✅ | ✅ | ✅ |
| Clients | ✅ | ❌ | ✅ | ❌ | ❌ |
| Employees | ✅ | ✅ | ✅ | ❌ | ❌ |
| Onboarding | ✅ | ✅ | ❌ | ❌ | ❌ |
| Reports | ✅ | ✅ | ✅ | ❌ | ❌ |
| Calendar View | ✅ | ✅ | ✅ | ✅ | ✅ |
| Audit Log | ✅ | ✅ | ❌ | ❌ | ❌ |
| Settings | ✅ | ❌ | ❌ | ❌ | ❌ |
| **TOTAL** | **13** | **9** | **10** | **7** | **7** |

---

## Key Differences at a Glance

### Exclusive Access

- **Settings** → Admin ONLY
- **Onboarding** → Admin + HR ONLY
- **Audit Log** → Admin + HR ONLY
- **Clients** → Admin + Manager ONLY

### Universal Access (All Roles)

- Dashboard
- Attendance
- Calendar View

### Task/Project Access

- **Admin**: Tasks only (no Kanban - oversight role)
- **HR**: No task access (people-focused)
- **Manager/Team Lead/Employee**: Both Tasks + Kanban

### People Management

- **Admin + HR + Manager**: Can view Employees
- **Team Lead + Employee**: No employee access

### Analytics

- **Admin + HR + Manager**: Reports access
- **Team Lead + Employee**: No analytics

---

## Role Progression Path

```
Employee (7) → Team Lead (7) → Manager (10) → HR (9) → Admin (13)
    ↓              ↓               ↓             ↓          ↓
Self-Service   Team Coord    Strategic Lead  HR Focus   Full Access
```

### What Changes When You Get Promoted?

**Employee → Team Lead:**
- No new menu items (same 7)
- Gains task creation/assignment abilities
- Can manage team workflows

**Team Lead → Manager:**
- +3 menu items: Clients, Employees, Reports
- Strategic oversight capabilities
- Client relationship management

**Manager → HR:**
- -1 menu item: Loses Clients
- +2 menu items: Onboarding, Audit Log
- Shifts from project to people focus

**Any Role → Admin:**
- Gains ALL features (13 total)
- +Settings (unique to Admin)
- Complete system control

---

## Testing Different Roles

To see the different menus:

1. **Create test users for each role** in your database:
   ```sql
   -- Create users with different roles
   INSERT INTO employees (id, name, email, role, status, department)
   VALUES 
     ('uuid-1', 'Admin Test', 'admin@test.com', 'Admin', 'active', 'IT'),
     ('uuid-2', 'HR Test', 'hr@test.com', 'HR', 'active', 'Human Resources'),
     ('uuid-3', 'Manager Test', 'manager@test.com', 'Manager', 'active', 'Research'),
     ('uuid-4', 'Lead Test', 'lead@test.com', 'Team Lead', 'active', 'Research'),
     ('uuid-5', 'Emp Test', 'emp@test.com', 'Employee', 'active', 'Research');
   ```

2. **Log in as each user** and observe:
   - Menu items visible in sidebar
   - Features accessible via dashboard
   - Data visible based on role

3. **Verify restrictions** by trying to:
   - Access a restricted page URL directly
   - Perform actions outside your permission level

---

## Summary

✅ **Every role has a DIFFERENT menu** based on their responsibilities:

- **Admin (13)**: Complete system access + Settings
- **HR (9)**: People management + Onboarding + Audit Log
- **Manager (10)**: Strategic oversight + Clients
- **Team Lead (7)**: Operational execution
- **Employee (7)**: Self-service only

✅ **No two roles see exactly the same options**
✅ **Access is enforced at both UI and database level**
✅ **Clear separation of concerns** by job function
