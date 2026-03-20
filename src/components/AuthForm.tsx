// src/components/AuthForm.tsx
import { FormEvent, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

type AuthMode = 'signin' | 'signup';

const roles = [
  'Admin',
  'HR',
  'Manager',
  'Team Lead',
  'Employee',
  'Intern',
];

export function AuthForm() {
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<string>('Employee');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        await signIn(email, password);
      } else {
        if (!fullName.trim()) {
          throw new Error('Please enter your full name');
        }

        // Check role limits
        const restrictedRoles = ['Admin', 'Manager', 'HR'];
        if (restrictedRoles.includes(role)) {
          const { count, error: countError } = await supabase
            .from('employees')
            .select('*', { count: 'exact', head: true })
            .eq('role', role);

          if (countError) throw countError;

          const limits: { [key: string]: number } = {
            'Admin': 2,
            'Manager': 2,
            'HR': 1
          };

          if ((count || 0) >= limits[role]) {
            throw new Error(`Cannot sign up as ${role}. Maximum limit of ${limits[role]} reached.`);
          }
        }

        await signUp(email, password, fullName.trim(), role);

        // Notify Admin
        try {
          await supabase.functions.invoke('admin-signup-alert', {
            body: { email, name: fullName.trim(), role }
          });
        } catch (notifyError) {
          console.error('Failed to notify admin:', notifyError);
          // Don't block the UI for notification failure, just log it
        }

        // after signup, go back to Sign In tab
        setMode('signin');
        alert('Account created successfully! Please sign in.');
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const isSignIn = mode === 'signin';

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md p-8">
        <div className="flex flex-col items-center mb-8">
          <div className="h-12 w-12 rounded-2xl bg-blue-600 flex items-center justify-center mb-3">
            <span className="text-white text-2xl">🧳</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Nexus</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            Employee &amp; Publication Workflow
          </p>
        </div>

        {/* Tabs */}
        <div className="flex mb-6 bg-slate-100 dark:bg-slate-700 rounded-full p-1">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`flex-1 py-2 rounded-full text-sm font-medium ${isSignIn
              ? 'bg-white dark:bg-slate-600 shadow-sm text-slate-900 dark:text-white'
              : 'text-slate-500 dark:text-slate-300 hover:text-slate-700 dark:hover:text-white'
              }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 py-2 rounded-full text-sm font-medium ${!isSignIn
              ? 'bg-white dark:bg-slate-600 shadow-sm text-slate-900 dark:text-white'
              : 'text-slate-500 dark:text-slate-300 hover:text-slate-700 dark:hover:text-white'
              }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="mb-4 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isSignIn && (
            <>
              {/* Full Name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-600 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                  placeholder="Enter your full name"
                />
              </div>

              {/* Role */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-600 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
              placeholder="you@example.com"
              required
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-600 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
              placeholder="Enter your password"
              required
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 inline-flex items-center justify-center space-x-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
          >
            {submitting ? (
              <span>Processing...</span>
            ) : isSignIn ? (
              <span>Sign In</span>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
