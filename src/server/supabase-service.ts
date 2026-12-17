import { createClient } from '@supabase/supabase-js';

import { supabaseUrl } from '@/env';
import { supabaseServiceRoleKey } from '@/env.server';
import type { Database } from '@/lib/supabase/database.types';

export function createServiceClient() {
  return createClient<Database>(supabaseUrl, supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
