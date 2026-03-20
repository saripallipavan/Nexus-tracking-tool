---
title: Add Freelancer and Intern Roles
status: in_progress
assignee: Antigravity
---

# Objective
Add "Freelancer" and "Intern" roles to the application to support broader workforce management.

# Tasks
- [x] Update `EmployeeRole` type in `src/lib/database.types.ts`.
- [x] Create SQL migration to add enum values to the database (`supabase/migrations/20251204_add_roles.sql`).
- [x] Update RBAC logic in `src/lib/rbac.ts` to include permissions for new roles.
- [x] Update `AddEmployeeModal.tsx` to include new roles in the dropdown.
- [x] Update `EmployeeDetailModal.tsx` to include new roles in the dropdown.
- [x] Fix type compatibility in `PerformanceReviews.tsx`.
- [ ] **User Action Required**: Apply the SQL migration to the Supabase database.
- [ ] Verify RLS policies for new roles (ensure they can access their own data).

# Implementation Details
- **Permissions**:
    - **Freelancer**: Similar to Employee but restricted to 'own' data scope. Can view/edit own tasks and attendance.
    - **Intern**: Similar to Employee but explicitly defined for tracking purposes.
- **UI Updates**: Added to role selection dropdowns in employee management modals.

# Verification
- Check if "Freelancer" and "Intern" appear in the "Add Employee" modal.
- Create a user with these roles and verify they can log in and see their dashboard.
