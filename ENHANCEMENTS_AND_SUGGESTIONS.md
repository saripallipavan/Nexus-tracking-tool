# Enhancements, Upgrades, and Future Roadmap

This document outlines a comprehensive list of potential improvements for the Nexus Tracking Tool, categorized by area of impact.

## 1. Functional Enhancements (New Features)

### Role-Specific Experiences
-   **Freelancer Dashboard**: Simplified view focusing solely on assigned tasks, deadlines, and payment status. Hide internal company news or irrelevant HR modules.
-   **Intern Learning Hub**: A dedicated section for interns with onboarding materials, learning resources, and a mentorship feedback loop.
-   **Client Portal**: Allow clients to log in (with limited access) to view project progress, approve deliverables, or submit requests directly.

### HR & Employee Management
-   **Org Chart Visualization**: Interactive tree view of the company hierarchy (who reports to whom).
-   **Leave Balance Accrual**: Automate leave balance calculations based on tenure and company policy (e.g., +1.5 days per month).
-   **Document Vault**: Secure storage for employee contracts, tax forms, and ID proofs within the Employee Profile.

### Task & Project Management
-   **Recurring Tasks**: Ability to set tasks that repeat daily, weekly, or monthly (e.g., "Weekly Status Report").
-   **Time Tracking**: Built-in timer for tasks to track actual hours spent vs. estimated.
-   **Gantt Chart**: Visual timeline view for project dependencies and schedules (extending the current Kanban/List views).

## 2. User Experience (UX) & UI Improvements

-   **Dark Mode**: Full system-wide dark mode support with a toggle in Settings.
-   **Global Search**: Enhance the search bar (Cmd+K) to search across *all* entities (Employees, Tasks, Papers, Clients) instantly.
-   **Breadcrumbs**: Add navigation trails (e.g., `Home > Employees > John Doe > Edit`) for easier navigation.
-   **Skeleton Loading**: Replace spinning loaders with "skeleton" placeholders for a smoother perceived load time.
-   **Mobile Responsiveness**: Audit and optimize complex tables and modals for better usability on mobile devices.

## 3. Technical & Performance Upgrades

-   **React Query (TanStack Query)**: Implement for robust server state management, caching, and background updates. This would replace many `useEffect` data fetching patterns.
-   **Virtualization**: Use `react-window` or `react-virtuoso` for large lists (e.g., Audit Logs, Employee List) to improve rendering performance.
-   **Debounced Search**: Implement debouncing on all search inputs to prevent excessive API calls.
-   **Image Optimization**: Use Supabase Image Transformations to serve resized/optimized profile pictures and attachments.

## 4. Security & Reliability

-   **Two-Factor Authentication (2FA)**: Enforce 2FA for Admin and HR roles using Supabase Auth MFA.
-   **Rate Limiting**: Protect API endpoints using Supabase Edge Functions to prevent abuse.
-   **Audit Log Expansion**: Track *read* access for sensitive data (e.g., "Who viewed this salary info?"), not just write actions.
-   **Automated Backups**: Ensure database backups are scheduled and verified (Supabase handles this, but verify retention policy).

## 5. Developer Experience & Quality Assurance

-   **E2E Testing**: Set up Playwright to automate critical user flows (Signup -> Login -> Create Task).
-   **Unit Testing**: Add Vitest for testing complex logic (e.g., leave balance calculations, payroll formulas).
-   **CI/CD Pipeline**: GitHub Actions workflow to run linting, type checking, and tests on every Pull Request.
-   **Storybook**: Document and test UI components in isolation to ensure consistency.

## 6. Future / Advanced Options

-   **AI Integration**:
    -   **Task Summarization**: AI to summarize long task threads or paper descriptions.
    -   **Writing Assistant**: AI helper for drafting emails or refining paper abstracts.
-   **Slack/Teams Integration**: Notifications sent directly to company chat channels when tasks are assigned or urgent alerts occur.
-   **Payroll Integration**: Direct API integration with payroll providers (e.g., Deel, Wise) to automate payments based on "Payment Details".

## Summary of Immediate "Low Hanging Fruit"
1.  **Dark Mode**: High visual impact, requested often.
2.  **Debounced Search**: Easy win for performance.
3.  **Forgot Password Flow**: Critical missing feature for user retention.
