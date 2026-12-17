import type { Metadata } from 'next';

import { safeNext } from '@/lib/auth/safe-next';
import { createMetadata } from '@/lib/metadata';

import { LoginForm } from './login-form';

export const metadata: Metadata = createMetadata({
  title: 'Sign in',
  description: 'Sign in to Capygames to keep your solve times, streaks and Premium archive access.',
  path: '/login',
  noIndex: true,
});

const ERRORS: Partial<Record<string, string>> & { auth: string } = {
  auth: "That sign-in link didn't work. Please try again.",
  link: 'That email link has expired or was already used. Sign in, or request a new link.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  return (
    <LoginForm
      next={safeNext(sp.next)}
      initialError={sp.error ? (ERRORS[sp.error] ?? ERRORS.auth) : null}
    />
  );
}
