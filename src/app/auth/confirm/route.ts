import { NextResponse } from 'next/server';

import { postAuthPath } from '@/lib/auth/finish';
import { safeNext } from '@/lib/auth/safe-next';
import { createClient } from '@/server/supabase';

// Email links using {{ .TokenHash }} land here. Unlike ?code= links these work
// when the email is opened in a different browser from the one that signed up.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  const next = safeNext(searchParams.get('next'));

  if (token_hash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error) {
      if (type === 'recovery') return NextResponse.redirect(`${origin}/reset-password`);
      return NextResponse.redirect(`${origin}${await postAuthPath(supabase, next)}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=link`);
}
