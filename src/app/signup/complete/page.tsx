import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { ensureProfile } from '@/lib/auth/profile';
import { safeNext } from '@/lib/auth/safe-next';
import { createClient } from '@/server/supabase';

import { CompleteForm } from './complete-form';

export const metadata: Metadata = { title: 'Choose a username', robots: { index: false } };

export default async function CompleteSignupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const next = safeNext((await searchParams).next);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  if (await ensureProfile(supabase, user)) redirect(next);
  return <CompleteForm next={next} />;
}
