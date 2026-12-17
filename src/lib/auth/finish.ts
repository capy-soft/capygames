import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/lib/supabase/database.types';

import { ensureProfile } from './profile';

/** Where to send a user who just got a session from a callback or email link. */
export async function postAuthPath(
  supabase: SupabaseClient<Database>,
  next: string,
): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return '/login?error=auth';
  const username = await ensureProfile(supabase, user);
  if (!username) return `/signup/complete?next=${encodeURIComponent(next)}`;
  // post_login=1 tells the client to migrate guest progress
  return next.includes('?') ? `${next}&post_login=1` : `${next}?post_login=1`;
}
