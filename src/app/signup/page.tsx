import type { Metadata } from 'next';

import { safeNext } from '@/lib/auth/safe-next';
import { createMetadata } from '@/lib/metadata';

import { SignupForm } from './signup-form';

export const metadata: Metadata = createMetadata({
  title: 'Sign up',
  description:
    'Create a free Capygames account to save your solve times and streaks across every device.',
  path: '/signup',
});

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  return <SignupForm next={safeNext(sp.next)} />;
}
