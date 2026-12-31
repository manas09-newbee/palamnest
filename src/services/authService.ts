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

export async function sendPasswordResetEmail(email: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured.');
  }

  const trimmed = email.trim();
  if (!trimmed) {
    throw new Error('Please enter your email address.');
  }

  const { error } = await client.auth.resetPasswordForEmail(trimmed, {
    redirectTo: window.location.origin,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function resendConfirmationEmail(email: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured.');
  }

  const trimmed = email.trim();
  if (!trimmed) {
    throw new Error('Please enter your email address.');
  }

  const { error } = await client.auth.resend({
    type: 'signup',
    email: trimmed,
  });
  if (error) {
    throw new Error(error.message);
  }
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
  phone?: string | null;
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
      phone: null,
      accountType: 'renter',
      profileVerified: false,
    };
  }

  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, phone, account_type')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !data) {
    return {
      id: user.id,
      email: user.email ?? null,
      fullName: fallbackDisplayName,
      phone: null,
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
      phone: row.phone?.trim() || null,
      accountType: 'renter',
      profileVerified: false,
    };
  }

  return {
    id: row.id,
    email: user.email ?? null,
    fullName: row.full_name?.trim() || fallbackDisplayName,
    phone: row.phone?.trim() || null,
    accountType: verifiedAccountType,
    profileVerified: true,
  };
}

export async function updateUserProfile(
  userId: string,
  updates: { fullName: string; phone: string | null },
): Promise<{ fullName: string; phone: string | null }> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured.');
  }

  const cleanName = updates.fullName.trim();
  const cleanPhone = updates.phone?.trim() || null;

  if (!cleanName) {
    throw new Error('Full name cannot be empty.');
  }
  if (cleanPhone && (cleanPhone.length < 7 || cleanPhone.length > 20)) {
    throw new Error('Please enter a valid phone number (7–20 characters).');
  }

  const { data, error } = await client
    .from('profiles')
    .update({
      full_name: cleanName,
      phone: cleanPhone,
    })
    .eq('id', userId)
    .select('full_name, phone')
    .single();

  if (error || !data) {
    throw new Error(
      `Could not update profile: ${error?.message ?? 'Unknown error'}`,
    );
  }

  const row = data as { full_name?: string | null; phone?: string | null };
  return {
    fullName: row.full_name?.trim() || cleanName,
    phone: row.phone?.trim() || null,
  };
}
