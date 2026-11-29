export type DataSourceMode = 'demo' | 'supabase';

export interface SupabaseRuntimeConfig {
  configured: boolean;
  mode: DataSourceMode;
  url: string | null;
  anonKey: string | null;
}

/**
 * Reads optional Supabase environment variables.
 * Never throws or prompts for credentials when absent; defaults cleanly to 'demo' mode.
 */
export function getSupabaseConfig(): SupabaseRuntimeConfig {
  const rawUrl = import.meta.env.VITE_SUPABASE_URL;
  const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const url = typeof rawUrl === 'string' && rawUrl.trim() ? rawUrl.trim() : null;
  const anonKey =
    typeof rawKey === 'string' && rawKey.trim() ? rawKey.trim() : null;

  const configured = Boolean(url && anonKey);

  return {
    configured,
    mode: configured ? 'supabase' : 'demo',
    url,
    anonKey,
  };
}
