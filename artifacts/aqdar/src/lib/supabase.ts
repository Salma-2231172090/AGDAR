import { createClient } from '@supabase/supabase-js';

const projectUrl = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabaseConfigured = Boolean(projectUrl && publishableKey);

// Supabase JS persists only its auth session; financial values are never stored here.
export const supabaseClient = supabaseConfigured
  ? createClient(projectUrl, publishableKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
        persistSession: true,
      },
    })
  : null;

export function requireSupabaseClient() {
  if (!supabaseClient) {
    throw new Error('إعداد اتصال Supabase غير مكتمل. تحقق من متغيرات بيئة التطبيق.');
  }

  return supabaseClient;
}
