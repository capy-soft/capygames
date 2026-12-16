// Supabase settings. Production sets the plain names by hand. Previews get theirs
// from the Vercel Supabase connection, which prefixes every name with STORAGE_.
// The plain names win, so a preview only uses its own database once Preview has
// no plain values. Each name is written out in full so Next inlines the public ones.

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_STORAGE_SUPABASE_URL || "";

export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_STORAGE_SUPABASE_ANON_KEY || "";

/** Server only: never import this into client code. */
export function supabaseServiceRoleKey(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.STORAGE_SUPABASE_SERVICE_ROLE_KEY || "";
}

/** The production project. Preview-only code checks this before it writes. */
export const PRODUCTION_PROJECT_REF = "ughgryiolpyfifnxgzem";
