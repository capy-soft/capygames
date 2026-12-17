import type { SupabaseClient, User } from '@supabase/supabase-js';

import type { Database } from '@/lib/supabase/database.types';

export const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

/**
 * Return the user's username, creating their profile from the username they
 * chose at signup (stored in user_metadata) when it does not exist yet.
 *
 * Signup can't insert the profile itself: with email confirmation on, signUp
 * returns no session, so the insert runs as anon and RLS rejects it. The
 * profile is created here on the first authenticated request instead.
 * Returns null when the user still needs to pick a username.
 */
export async function ensureProfile(
  supabase: SupabaseClient<Database>,
  user: User,
): Promise<string | null> {
  const { data: existing } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', user.id)
    .maybeSingle();
  if (existing) return existing.username;

  const wanted = user.user_metadata.username as unknown;
  if (typeof wanted !== 'string' || !USERNAME_RE.test(wanted)) return null;

  const { error } = await supabase.from('profiles').insert({ id: user.id, username: wanted });
  return error ? null : wanted;
}
