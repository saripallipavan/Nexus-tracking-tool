# SMTP Configuration Guide

To enable email notifications for Welcome Emails, Task Assignments, and Leave Approvals, you must configure the SMTP secrets in your Supabase project.

## Option 1: Supabase Dashboard (Recommended)

1.  Go to your **Supabase Project Dashboard**.
2.  Navigate to **Edge Functions** (or **Settings** > **Edge Functions** if applicable, generally these occupy **environment variables**).
    *   Actually, usually secrets are set in **Settings** > **Edge Functions** > **Secrets?**
    *   OR **Settings** > **API** > **Edge Functions**.
    *   Look for "Secrets" or "Management".
    *   More commonly: **Settings -> Edge Functions -> Secrets** is not a path. It is **Settings -> Environment Variables** or **Edge Functions -> Secrets** button.
    *   Go to **Edge Functions** in the left sidebar. You should see your functions listed.
    *   There is usually a **"Manage Secrets"** or **"Secrets"** button at the top right.

3.  Add the following **Secrets** (ENV Variables):

    *   **Name**: `SMTP_HOST`
        *   **Value**: `smtp.hostinger.com`
    *   **Name**: `SMTP_PORT`
        *   **Value**: `465`
    *   **Name**: `SMTP_USER`
        *   **Value**: `mathew.tailor@nexusglobalpublications`
    *   **Name**: `SMTP_PASS`
        *   **Value**: `Mohana@01`

## Option 2: Using Supabase CLI

If you have the Supabase CLI installed and linked:

```bash
npx supabase secrets set SMTP_HOST=smtp.hostinger.com
npx supabase secrets set SMTP_PORT=465
npx supabase secrets set SMTP_USER=mathew.tailor@nexusglobalpublications
npx supabase secrets set SMTP_PASS=Mohana@01
```

## Functions Using Email

The following Edge Functions are configured to use these settings:
1.  `send-notification-email` (Generic)
2.  `task-assignment-email` (Notifies assignees of new tasks)
3.  `leave-approval-email` (Notifies users of leave status)
4.  `welcome-email` (Sends welcome packet to new employees)
5.  `admin-signup-alert` (🔔 **New!** Notifies admin when a new user signs up)

## Deployment

After setting the secrets, you must deploy your functions if you haven't already.

```bash
npx supabase functions deploy welcome-email
npx supabase functions deploy task-assignment-email
npx supabase functions deploy leave-approval-email
npx supabase functions deploy send-notification-email
npx supabase functions deploy admin-signup-alert
```

### Admin Notification Settings
By default, the `admin-signup-alert` function sends emails to the `SMTP_USER` address. 
If you want to send alerts to a DIFFERENT email address, set the `ADMIN_EMAIL` secret:

```bash
supabase secrets set ADMIN_EMAIL=your-admin@email.com
```
