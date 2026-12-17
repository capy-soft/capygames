'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

import { migrateGuestProgress } from '@/lib/guest-progress';

export function PostLoginMigrate() {
  const params = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (!params.get('post_login')) return;
    void migrateGuestProgress().finally(() => {
      router.replace('/', { scroll: false });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
