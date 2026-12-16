import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, supabaseServiceRoleKey } from "./env";

export function createServiceClient() {
  return createClient(
    SUPABASE_URL,
    supabaseServiceRoleKey(),
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
