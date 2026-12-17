import { NextResponse } from 'next/server';

import { USERNAME_RE } from '@/lib/auth/profile';
import { createServiceClient } from '@/server/supabase-service';

// Username availability for the signup form. profiles is only readable by
// signed-in users, so anonymous visitors can't check it directly.
export async function GET(request: Request) {
  const u = new URL(request.url).searchParams.get('u') ?? '';
  if (!USERNAME_RE.test(u)) return NextResponse.json({ available: false, reason: 'invalid' });
  const { data } = await createServiceClient()
    .from('profiles')
    .select('id')
    .ilike('username', u.replace(/_/g, '\\_'))
    .maybeSingle();
  return NextResponse.json({ available: !data });
}
