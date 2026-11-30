import type { Session, User } from '@supabase/supabase-js';
import type {
  AccountType,
  PublicSignupAccountType,
  UserProfile,
} from '../types/property';
import { getSupabaseClient } from './supabaseClient';

export interface SignUpParams {
  fullName: string;
  email: string;
  password: string;
  accountType: PublicSignupAccountType;
}

export interface SignUpResult {
  user: User | null;
  session: Session | null;
  needsEmailConfirmation: boolean;
}

export async function signUpUser({
  fullName,
  email,
  password,
  accountType,
}: SignUpParams): Promise<SignUpResult> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured.');
  }

  // Strictly enforce only renter or owner for public registration
  const safeAccountType: PublicSignupAccountType =
    accountType === 'owner' ? 'owner' : 'renter';

  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
        account_type: safeAccountType,
      },
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  return {
    user: data.user,
    session: data.session,
    needsEmailConfirmation: Boolean(data.user && !data.session),
  };
}

export async function signInUser(email: string, password: string): Promise<Session> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new Error(error.message);
  }

  if (!data.session) {
    throw new Error(
      'Sign-in did not establish an active session. Please check if your email is confirmed.',
    );
  }

  return data.session;
}

export async function signOutUser(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const { error } = await client.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}

interface RawProfileRow {
  id: string;
  full_name?: string | null;
  account_type?: string | null;
}

function parseVerifiedAccountType(raw: unknown): AccountType | null {
  if (raw === 'owner' || raw === 'renter' || raw === 'admin') {
    return raw;
  }
  return null;
}

export async function loadUserProfile(user: User): Promise<UserProfile> {
  const client = getSupabaseClient();
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fallbackDisplayName =
    typeof metadata.full_name === 'string' && metadata.full_name.trim()
      ? metadata.full_name.trim()
      : user.email?.split('@')[0] ?? 'PalamNest User';

  // Fail closed: never grant owner/admin privileges unless verified from public.profiles
  if (!client) {
    return {
      id: user.id,
      email: user.email ?? null,
      fullName: fallbackDisplayName,
      accountType: 'renter',
      profileVerified: false,
    };
  }

  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, account_type')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !data) {
    return {
      id: user.id,
      email: user.email ?? null,
      fullName: fallbackDisplayName,
      accountType: 'renter',
      profileVerified: false,
    };
  }

  const row = data as RawProfileRow;
  const verifiedAccountType = parseVerifiedAccountType(row.account_type);
  if (!verifiedAccountType) {
    return {
      id: row.id || user.id,
      email: user.email ?? null,
      fullName: row.full_name?.trim() || fallbackDisplayName,
      accountType: 'renter',
      profileVerified: false,
    };
  }

  return {
    id: row.id,
    email: user.email ?? null,
    fullName: row.full_name?.trim() || fallbackDisplayName,
    accountType: verifiedAccountType,
    profileVerified: true,
  };
}
