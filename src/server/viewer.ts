import { cache } from 'react';

import { isPremiumSub, type Viewer } from '@/lib/viewer';
import { createClient } from '@/server/supabase';

/** The current request's user and tier. Cached per request. */
export const getViewer = cache(async (): Promise<Viewer> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, username: null, tier: 'guest', subscription: null };

  const [{ data: profile }, { data: sub, error: subErr }] = await Promise.all([
    supabase.from('profiles').select('username').eq('id', user.id).maybeSingle(),
    supabase
      .from('subscriptions')
      .select('status, current_period_end, cancel_at_period_end')
      .eq('user_id', user.id)
      .maybeSingle(),
  ]);
  if (subErr && subErr.code !== 'PGRST116')
    console.error('[viewer] subscription lookup failed:', subErr.message);

  const subscription = sub ?? null;
  return {
    supabase,
    user,
    username: profile?.username ?? null,
    tier: isPremiumSub(subscription) ? 'premium' : 'free',
    subscription,
  };
});
