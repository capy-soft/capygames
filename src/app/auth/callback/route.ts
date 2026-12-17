import { NextResponse } from 'next/server';

import { postAuthPath } from '@/lib/auth/finish';
import { safeNext } from '@/lib/auth/safe-next';
import { createClient } from '@/server/supabase';

// OAuth (Google) and default PKCE email links land here with ?code=
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = safeNext(searchParams.get('next'));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (next === '/reset-password') return NextResponse.redirect(`${origin}/reset-password`);
      return NextResponse.redirect(`${origin}${await postAuthPath(supabase, next)}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
