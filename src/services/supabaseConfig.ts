export type DataSourceMode = 'demo' | 'supabase';

export interface SupabaseRuntimeConfig {
  configured: boolean;
  mode: DataSourceMode;
  url: string | null;
  publishableKey: string | null;
  error: string | null;
}

interface ServerConfigResponse {
  configured?: boolean;
  mode?: DataSourceMode;
  supabaseUrl?: string | null;
  supabasePublishableKey?: string | null;
  error?: string;
}

function isSecretKeyClientGuard(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
      const payload = JSON.parse(atob(padded)) as { role?: unknown };
      if (payload?.role === 'service_role') return true;
    } catch {
      return false;
    }
  }
  return false;
}

function readViteFallbackConfig(): SupabaseRuntimeConfig {
  const rawUrl = import.meta.env.VITE_SUPABASE_URL;
  const rawKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  const url = typeof rawUrl === 'string' && rawUrl.trim() ? rawUrl.trim() : null;
  const publishableKey =
    typeof rawKey === 'string' && rawKey.trim() ? rawKey.trim() : null;

  if (publishableKey && isSecretKeyClientGuard(publishableKey)) {
    return {
      configured: false,
      mode: 'demo',
      url: null,
      publishableKey: null,
      error:
        'A secret or service_role key was detected in client environment variables. Refusing to use it.',
    };
  }

  const configured = Boolean(url && publishableKey);
  return {
    configured,
    mode: configured ? 'supabase' : 'demo',
    url,
    publishableKey,
    error: null,
  };
}

/**
 * Loads Supabase configuration from the server-side /api/config endpoint first
 * (so Google AI Studio Secrets stored in process.env work securely without hardcoding),
 * falling back to optional VITE_ variables only for static-only hosting.
 */
export async function loadRuntimeSupabaseConfig(): Promise<SupabaseRuntimeConfig> {
  try {
    const response = await fetch('/api/config', {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    if (response.ok) {
      const data = (await response.json()) as ServerConfigResponse;

      if (data.error) {
        return {
          configured: false,
          mode: 'demo',
          url: null,
          publishableKey: null,
          error: data.error,
        };
      }

      if (data.configured && data.supabaseUrl && data.supabasePublishableKey) {
        if (isSecretKeyClientGuard(data.supabasePublishableKey)) {
          return {
            configured: false,
            mode: 'demo',
            url: null,
            publishableKey: null,
            error:
              'A secret or service_role key was returned instead of a publishable key. Refusing to initialize Supabase.',
          };
        }

        return {
          configured: true,
          mode: 'supabase',
          url: data.supabaseUrl,
          publishableKey: data.supabasePublishableKey,
          error: null,
        };
      }

      // Server explicitly responded unconfigured -> check optional VITE_ fallback before defaulting to demo
      const viteFallback = readViteFallbackConfig();
      if (viteFallback.configured || viteFallback.error) {
        return viteFallback;
      }

      return {
        configured: false,
        mode: 'demo',
        url: null,
        publishableKey: null,
        error: null,
      };
    }
  } catch {
    // /api/config unavailable (e.g. static hosting preview); use VITE_ fallback if present
  }

  return readViteFallbackConfig();
}
