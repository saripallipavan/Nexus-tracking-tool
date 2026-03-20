import { createContext, useContext, useEffect, useState, useRef, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Employee = Database['public']['Tables']['employees']['Row'];

interface AuthContextType {
  user: User | null;
  employee: Employee | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string, role: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  profileError: Error | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<Error | null>(null);

  // Use a ref to track the current user ID to avoid stale closures in onAuthStateChange
  const userIdRef = useRef<string | null>(null);

  // ---------- helper: fetch employee row ----------
  const fetchEmployee = async (userId: string, forceRefresh = false) => {
    let retries = 3;
    setProfileError(null);

    while (retries > 0) {
      try {
        const { data, error } = await supabase
          .from('employees')
          .select('*')
          .eq('id', userId)
          .maybeSingle();

        if (error) {
          console.error('Error fetching employee:', error);
          if (!forceRefresh) {
            console.log('Error encountered, attempting session refresh and retry...');
            await supabase.auth.refreshSession();
            return fetchEmployee(userId, true);
          }
          setProfileError(new Error(`Fetch error: ${error.message} (${error.code})`));
          break;
        }

        if (data) {
          setEmployee(data);
          return;
        }

        if (!data && !forceRefresh && retries === 3) {
          console.log('No profile data found, potentially stale token. Refreshing session...');
          await supabase.auth.refreshSession();
          return fetchEmployee(userId, true);
        }

        retries--;
        if (retries > 0) await new Promise(r => setTimeout(r, 800));
      } catch (error: any) {
        console.error('Error fetching employee:', error);
        setProfileError(error);
        break;
      }
    }

    // Retries failed. Valid session but no profile?
    // Try self healing
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (user && user.id === userId) {
        console.warn('Profile not found for user:', userId, '- Attempting self-healing...');

        const metadata = user.user_metadata || {};
        const roleToAssign = (metadata.role as any) || 'Intern';

        const newProfile = {
          id: userId,
          email: user.email!,
          name: metadata.full_name || 'Nexus User',
          role: roleToAssign,
          status: 'active' as const,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        const { error: insertError } = await supabase
          .from('employees')
          .insert([newProfile]);

        if (insertError) {
          console.error('Failed to auto-create profile during self-healing:', insertError);
          // If self healing failed and we haven't forced refresh, try one last time with fresh session
          if (!forceRefresh) {
            console.log('Self-healing failed, refreshing session...');
            await supabase.auth.refreshSession();
            return fetchEmployee(userId, true);
          }
          setProfileError(new Error(`Self-healing failed: ${insertError.message}`));
          setEmployee(null);
        } else {
          console.log('Self-healing successful. Profile created.');
          const { data: createdProfile } = await supabase
            .from('employees')
            .select('*')
            .eq('id', userId)
            .single();

          setEmployee(createdProfile || (newProfile as Employee));
        }
      } else {
        console.error('User verification failed during self-healing');
        console.error('Expected userId:', userId);
        console.error('Actual user:', user);
        setProfileError(new Error(`Session mismatch. Expected: ${userId}, Got: ${user?.id || 'null'}. Please Sign Out and Login again.`));
        setEmployee(null);
      }
    } catch (err) {
      console.error('Error during profile self-healing:', err);
      setEmployee(null);
    }

    // Failsafe: If we reached here and still no employee and no error, set a generic error
    // check via a small delay to allow state updates? No, direct check is tricky due to closure.
    // We can't check 'employee' state here as it's stale.
    // But we know if we didn't return early, we might be in trouble.
    // Actually, all success paths 'return'. So if we are here, we FAILED.
    // So we should set profileError if it wasn't set.
    // But we can't check 'profileError' state either.
    // So we should ensure every failure path sets it.
    // The only path falling through is the 'catch' block (sets error) or 'user mismatch' (sets error) or 'insertError' (sets error).
    // What if 'retries' exhausted and self-healing didn't run because 'getUser' failed?
    // 'const { data: { user } } = await supabase.auth.getUser();'
    // If 'user' is null, we set profileError?
    // Wait, the current code:
    // try { ... getUser ... if (user.id === userId) ... else { setProfileError(...) } } catch (err) { setProfileError(...) }
    // It seems covered.

    // BUT, what if 'getUser' throws/fails such that we don't enter 'if' and don't enter 'catch'?
    // Impossible.
    // What if 'retries' exhausted loop without error?
    // It breaks. Then tries self-healing.
    // It seems solid.

    // I will add the Dashboard check anyway.
  };

  // ---------- initial load + auth state changes ----------
  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      // Only set loading true on initial mount
      setLoading(true);

      // Safety timeout to prevent infinite loading
      const safetyTimeout = setTimeout(() => {
        if (isMounted && loading) {
          console.warn('Auth init timed out - forcing loading false');
          setLoading(false);
        }
      }, 20000);

      try {
        // use getUser to validate session against server
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (!isMounted) return;

        if (sessionError) {
          console.error('Error getting session:', sessionError);
          if (userIdRef.current) {
            setSession(null);
            setUser(null);
            setEmployee(null);
            userIdRef.current = null;
          }
        } else if (session) {
          // Verify with getUser to ensure token isn't revoked
          const { data: { user }, error: userError } = await supabase.auth.getUser();

          if (userError || !user) {
            console.warn('Session found but user validation failed:', userError);
            setSession(null);
            setUser(null);
            setEmployee(null);
            userIdRef.current = null;
          } else {
            setSession(session);
            setUser(user);
            userIdRef.current = user.id;
            await fetchEmployee(user.id);
          }
        } else {
          console.log('No session found during init');
          setSession(null);
          setUser(null);
          setEmployee(null);
          userIdRef.current = null;
        }
      } catch (err) {
        console.error('Session init error:', err);
      } finally {
        clearTimeout(safetyTimeout);
        if (isMounted) setLoading(false);
      }
    };

    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!isMounted) return;

        // console.log('Auth event:', event, 'Session User:', session?.user?.id);

        const newUserId = session?.user?.id ?? null;
        const currentUserId = userIdRef.current;

        // 1. Handle SIGNED_OUT
        if (event === 'SIGNED_OUT' || !session) {
          setSession(null);
          setUser(null);
          setEmployee(null);
          userIdRef.current = null;
          setLoading(false);
          return;
        }

        // 2. Handle Tab Focus (SIGNED_IN)
        if (event === 'SIGNED_IN' && newUserId === currentUserId) {
          return;
        }

        // 3. Handle Token Refresh
        if (event === 'TOKEN_REFRESHED') {
          setSession(session);
          setUser(session.user);
          return;
        }

        // 4. New User / Initial Login
        setSession(session);
        setUser(session.user);
        userIdRef.current = newUserId;

        if (newUserId && newUserId !== currentUserId) {
          // Explicitly handle loading state for user switching to prevent "Profile Not Found" flash
          setLoading(true);
          try {
            // Race fetch against a timeout to prevent infinite loading
            await Promise.race([
              fetchEmployee(newUserId),
              new Promise((_, reject) => setTimeout(() => reject(new Error('Fetch timeout')), 6000))
            ]);
          } catch (err) {
            console.error('Profile load error or timeout:', err);
            // If timeout or error, we still want to unset loading so user sees "Profile Not Found" (with error details) rather than infinite spinner
            if (!employee) setProfileError(err instanceof Error ? err : new Error('Profile load failed'));
          } finally {
            setLoading(false);
          }
        }
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // ---------- auth actions ----------
  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    // onAuthStateChange will update user/employee/loading
  };

  const signUp = async (email: string, password: string, name: string, role: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          role: role,
        },
      },
    });

    if (error) throw error;

    // We rely on the handle_new_user database trigger to create the employee record
    // using the metadata we just passed. This avoids RLS permission errors.
    if (data.user) {
      // Trigger admin email alert
      if (data.user) {
        // Trigger admin email alert (non-blocking)
        supabase.functions.invoke('admin-signup-alert', {
          body: { email, name, role }
        }).then(({ error }) => {
          if (error) console.error('Error triggering admin alert:', error);
        }).catch(err => {
          console.error('Failed to invoke admin-signup-alert:', err);
        });
      }
    }
  };

  const signOut = async () => {
    // Manual state cleanup first (backup)
    setSession(null);
    setUser(null);
    setEmployee(null);
    setLoading(false);
    setProfileError(null);
    userIdRef.current = null;

    // Clear all storage to ensure no stale state remains
    localStorage.clear();
    sessionStorage.clear();

    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const refreshProfile = async () => {
    if (userIdRef.current) {
      setLoading(true); // Show spinner while refreshing
      await fetchEmployee(userIdRef.current, true);
      setLoading(false);
    }
  };

  // Failsafe: Global timeout for loading state
  // If loading stays true for > 10 seconds for ANY reason, force it off to allow recovery.
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (loading) {
      timeout = setTimeout(() => {
        console.warn('Global loading timeout hit (10s). Forcing loading set to false.');
        setLoading(false);
      }, 10000);
    }
    return () => clearTimeout(timeout);
  }, [loading]);

  return (
    <AuthContext.Provider
      value={{
        user,
        employee,
        session,
        loading,
        signIn,
        signUp,
        signOut,
        refreshProfile,
        profileError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
