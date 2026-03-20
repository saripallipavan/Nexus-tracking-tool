import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables');
  // fallback for build time/dev to prevent crash before UI loads
  if (typeof window !== 'undefined') {
    document.body.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;background:#0f172a;color:white;font-family:sans-serif;text-align:center;padding:20px;">
        <h1 style="color:#ef4444;margin-bottom:10px;">Configuration Error</h1>
        <p style="max-width:500px;line-height:1.5;">The application cannot connect to the database because the environment variables are missing.</p>
        <div style="background:#1e293b;padding:15px;border-radius:8px;margin-top:20px;text-align:left;">
          <code style="color:#94a3b8;">VITE_SUPABASE_URL</code><br/>
          <code style="color:#94a3b8;">VITE_SUPABASE_ANON_KEY</code>
        </div>
        <p style="margin-top:20px;color:#94a3b8;font-size:0.875rem;">Please configure these in your Vercel Project Settings.</p>
      </div>
    `;
  }
}

export const supabase = createClient<any>(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      storage: localStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  });
