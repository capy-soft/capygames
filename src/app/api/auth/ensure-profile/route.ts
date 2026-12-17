import { NextResponse } from 'next/server';

import { ensureProfile } from '@/lib/auth/profile';
import { createClient } from '@/server/supabase';

// Called by the login form after a password sign-in.
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const username = await ensureProfile(supabase, user);
  return NextResponse.json({ username, needsUsername: !username });
}
