import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SupabaseRuntimeConfig } from './supabaseConfig';

let sharedClient: SupabaseClient | null = null;
let initializedKeySignature: string | null = null;

/**
 * Initializes and returns the single shared Supabase client instance.
 * Configures session persistence, automatic token refresh, and URL session recovery.
 */
export function initializeSupabaseClient(
  config: SupabaseRuntimeConfig,
): SupabaseClient | null {
  if (!config.configured || !config.url || !config.publishableKey) {
    sharedClient = null;
    initializedKeySignature = null;
    return null;
  }

  const signature = `${config.url}::${config.publishableKey}`;
  if (sharedClient && initializedKeySignature === signature) {
    return sharedClient;
  }

  sharedClient = createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'palamnest-auth-session',
    },
  });
  initializedKeySignature = signature;

  return sharedClient;
}

export function getSupabaseClient(): SupabaseClient | null {
  return sharedClient;
}
