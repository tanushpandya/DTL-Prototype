import { createClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    // Support accidental dashboard URL paste or trailing /rest/v1/ path
    if (parsed.hostname === 'supabase.com' && parsed.pathname.includes('/project/')) {
      const match = parsed.pathname.match(/\/project\/([a-z0-9]+)/i);
      if (match) return `https://${match[1]}.supabase.co`;
    }
    return parsed.origin;
  } catch {
    return trimmed.replace(/\/+$/, '');
  }
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const isPlaceholder =
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl.includes('your-project-ref') ||
  supabaseAnonKey.includes('your-supabase-');

export const isSupabaseConfigured = () => !isPlaceholder;

export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    })
  : null;
