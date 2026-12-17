'use client';

import { useRef, useState } from 'react';

import { USERNAME_RE } from '@/lib/auth/profile';

export type UsernameStatus = 'idle' | 'checking' | 'ok' | 'taken' | 'invalid';

export function useUsernameCheck() {
  const [username, setUsername] = useState('');
  const [status, setStatus] = useState<UsernameStatus>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function onChange(u: string) {
    setUsername(u);
    if (timer.current) clearTimeout(timer.current);
    if (!u) {
      setStatus('idle');
      return;
    }
    if (!USERNAME_RE.test(u)) {
      setStatus('invalid');
      return;
    }
    setStatus('checking');
    const check = async () => {
      try {
        const res = await fetch(`/api/auth/username?u=${encodeURIComponent(u)}`);
        const { available } = (await res.json()) as { available: boolean };
        setStatus(available ? 'ok' : 'taken');
      } catch {
        setStatus('idle');
      }
    };
    timer.current = setTimeout(() => {
      void check();
    }, 400);
  }

  const hint =
    status === 'ok'
      ? 'Available'
      : status === 'taken'
        ? 'Taken'
        : status === 'invalid'
          ? '3–20 letters, numbers or _'
          : status === 'checking'
            ? 'Checking…'
            : '3–20 letters, numbers or _';

  return { username, status, hint, onChange };
}
