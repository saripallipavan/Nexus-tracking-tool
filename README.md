# Nexus - Research Paper & Employee Management System

A comprehensive management system for research organizations to track papers, manage authors, assign tasks, and monitor employee attendance.

## Features

### Core Functionality
- ✅ **Employee Management** - Manage team members with role-based access control
- ✅ **Attendance Tracking** - Clock in/out system with work mode tracking (Office/WFH)
- ✅ **Author Management** - Maintain author database with approval workflow
- ✅ **Paper Management** - Track research papers through submission to publication
- ✅ **Task Management** - Assign and track work across team members
- ✅ **Notifications** - Real-time alerts and updates
- ✅ **Error Logging** - Comprehensive error tracking and monitoring

### Security Features
- 🔒 Row Level Security (RLS) on all database tables
- 🔒 Role-based access control (Admin, HR, Manager, Team Lead, Employee)
- 🔒 Secure authentication via Supabase Auth
- 🔒 Protected API endpoints

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Authentication + Realtime)
- **Build Tool**: Vite
- **UI Icons**: Lucide React
- **State Management**: React Context API
- **Form Handling**: Native React

## User Roles

| Role | Permissions |
|------|-------------|
| **Admin** | Full system access, manage statuses, view error logs |
| **HR** | Manage employees, onboarding/offboarding, approve authors |
| **Manager** | Create tasks, approve authors, update papers, approve attendance |
| **Team Lead** | Create and assign tasks, manage team workflows |
| **Employee** | View assigned tasks, clock in/out, create papers, submit authors |

See [USER_GUIDE.md](USER_GUIDE.md) for detailed role permissions.

## Quick Start

### Prerequisites
- Node.js 18+ installed
- Supabase account
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd nexus
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**

   Create a `.env` file in the root directory:
   ```env
   VITE_SUPABASE_URL=your-supabase-project-url
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

4. **Database Setup**

   The database migrations are in `supabase/migrations/`. All tables and RLS policies are configured automatically.

5. **Run development server**
   ```bash
   npm run dev
   ```

6. **Build for production**
   ```bash
   npm run build
   ```

## Project Structure

```
nexus/
├── src/
│   ├── components/          # React components
│   │   ├── modals/         # Modal dialogs
│   │   ├── AuthForm.tsx    # Login/Register
│   │   ├── Dashboard.tsx   # Main dashboard
│   │   ├── AttendanceManagement.tsx
│   │   ├── AuthorManagement.tsx
│   │   ├── PaperManagement.tsx
│   │   └── TaskManagement.tsx
│   ├── contexts/           # React context providers
│   │   ├── AuthContext.tsx
│   │   └── ToastContext.tsx
│   ├── hooks/              # Custom React hooks
│   ├── lib/                # Utilities and configs
│   │   ├── supabase.ts    # Supabase client
│   │   ├── errors.ts      # Error handling
│   │   └── database.types.ts
│   └── main.tsx           # Entry point
├── supabase/
│   └── migrations/        # Database migrations
├── USER_GUIDE.md          # Complete user documentation
├── QUICK_REFERENCE.md     # Quick reference guide
└── README.md             # This file
```

## Database Schema

### Main Tables
- **employees** - User profiles with roles and departments
- **attendance** - Daily clock in/out records
- **authors** - Research author database
- **papers** - Research paper tracking
- **tasks** - Work assignments
- **statuses** - Paper workflow statuses
- **notifications** - User notifications
- **error_logs** - System error tracking

See [USER_GUIDE.md](USER_GUIDE.md) for complete schema documentation.

## Documentation

- [USER_GUIDE.md](USER_GUIDE.md) - Complete user guide with detailed features and workflows
- [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - Quick reference for common tasks and queries

## Creating Your First User

1. **Register through the UI**
   - Go to the login page
   - Click "Sign Up"
   - Enter email and password

2. **Create employee record**
   ```sql
   -- Get the auth user ID
   SELECT id, email FROM auth.users WHERE email = 'your@email.com';

   -- Create employee record
   INSERT INTO employees (id, name, email, role, status, department)
   VALUES (
     'auth-user-id-from-above',
     'Your Name',
     'your@email.com',
     'Admin',
     'active',
     'Management'
   );
   ```

## Common Tasks

### Adding an Author
1. Navigate to "Authors" page
2. Click "Add Author" button
3. Fill in the form
4. Submit (auto-approved for Managers/HR/Admin)

### Creating a Task
1. Navigate to "Tasks" page
2. Click "Create Task" (Team Lead+ only)
3. Fill in details and assign to employee
4. Set priority and deadline

### Creating a Paper
1. Navigate to "Papers" page
2. Click "New Paper"
3. Fill in paper details
4. Select corresponding author
5. Set initial status

### Clocking In/Out
1. Navigate to "Attendance" page
2. Click "Clock In" when arriving
3. Click "Clock Out" when leaving

## Development

### Available Scripts

```bash
npm run dev        # Start development server
npm run build      # Build for production
npm run preview    # Preview production build
npm run lint       # Run ESLint
npm run typecheck  # TypeScript type checking
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anonymous key |

## Troubleshooting

### Employee data not showing after login
Ensure an employee record exists with the same ID as the auth user:
```sql
SELECT * FROM employees WHERE id = 'your-auth-user-id';
```

### Cannot create tasks
Only Team Leads, Managers, and Admins can create tasks. Check your role:
```sql
SELECT role FROM employees WHERE id = 'your-id';
```

### Author not appearing
If you're not Manager/HR/Admin, your author needs approval. Check the "Pending Approval" filter.

See [QUICK_REFERENCE.md](QUICK_REFERENCE.md) for more troubleshooting tips.

## Security

- All tables have Row Level Security (RLS) enabled
- Role-based permissions enforced at database level
- Secure authentication via Supabase Auth
- Error logging for monitoring and debugging
- Input validation and sanitization

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run type checking and linting
5. Submit a pull request

## License

[Add your license here]

## Support

For issues and questions:
- Check the [USER_GUIDE.md](USER_GUIDE.md)
- Check the [QUICK_REFERENCE.md](QUICK_REFERENCE.md)
- Review error logs (Admin only)
- Contact system administrator

## Version

- **Version**: 1.0.0
- **Last Updated**: October 2025
- **Database**: Supabase PostgreSQL
- **Framework**: React 18 + TypeScript

---

Built with ❤️ for research organizations
