import type { User } from '@supabase/supabase-js';
import type { StudentWorkspace } from '../../domain/scenarios/types';
import { studentWorkspaceSchema, WORKSPACE_FORMAT_VERSION } from '../persistence/schema';
import { getSupabaseClient } from './client';

export interface AuthActionResult {
  ok: boolean;
  error: string | null;
  message?: string;
}

export async function getCurrentSupabaseUser(): Promise<User | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getUser();
  return data.user ?? null;
}

export async function signUpWithEmailPassword(
  email: string,
  password: string
): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      error: 'Supabase is not configured in .env.local yet. App is running in local-only mode.',
    };
  }
  const { data, error } = await client.auth.signUp({ email, password });
  if (error) {
    return { ok: false, error: error.message };
  }
  if (!data.session) {
    return {
      ok: true,
      error: null,
      message: 'Account created! Check your email inbox to confirm your address before signing in.',
    };
  }
  return { ok: true, error: null, message: 'Signed up and synced!' };
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      error: 'Supabase is not configured in .env.local yet. App is running in local-only mode.',
    };
  }
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, error: null, message: 'Signed in successfully.' };
}

export async function signOutSupabase(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

export async function fetchRemoteWorkspace(
  userId: string
): Promise<{ workspace: StudentWorkspace | null; updatedAt: string | null; error: string | null }> {
  const client = getSupabaseClient();
  if (!client) {
    return { workspace: null, updatedAt: null, error: null };
  }

  const { data, error } = await client
    .from('user_workspaces')
    .select('workspace_data, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return { workspace: null, updatedAt: null, error: error.message };
  }
  if (!data) {
    return { workspace: null, updatedAt: null, error: null };
  }

  const parsed = studentWorkspaceSchema.safeParse(data.workspace_data);
  if (!parsed.success) {
    return {
      workspace: null,
      updatedAt: data.updated_at ?? null,
      error: 'Remote cloud workspace schema did not match this version of GradeOrbit.',
    };
  }

  return {
    workspace: parsed.data,
    updatedAt: data.updated_at ?? null,
    error: null,
  };
}

export async function saveRemoteWorkspace(
  userId: string,
  workspace: StudentWorkspace
): Promise<{ ok: boolean; error: string | null }> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: null };
  }

  const { error } = await client.from('user_workspaces').upsert(
    {
      user_id: userId,
      workspace_data: workspace,
      format_version: WORKSPACE_FORMAT_VERSION,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, error: null };
}
