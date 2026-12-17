import { z } from 'zod';

/**
 * Public environment, validated once at import. This file and `env.server.ts`
 * are the only modules allowed to read `process.env` (lint-enforced).
 *
 * Each variable is read by its full name so Next.js can inline NEXT_PUBLIC_*
 * values into client bundles. Empty strings count as unset, because an empty
 * Vercel variable otherwise slips past `??` fallbacks.
 */
const schema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().optional(),
  NEXT_PUBLIC_VERCEL_ENV: z.enum(['production', 'preview', 'development']).optional(),
  NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  NEXT_PUBLIC_STORAGE_SUPABASE_URL: z.url().optional(),
  NEXT_PUBLIC_STORAGE_SUPABASE_ANON_KEY: z.string().optional(),
});

export function unsetIfBlank(value: string | undefined): string | undefined {
  return value === '' ? undefined : value;
}

export const env = schema.parse({
  NEXT_PUBLIC_SITE_URL: unsetIfBlank(process.env.NEXT_PUBLIC_SITE_URL),
  NEXT_PUBLIC_VERCEL_ENV: unsetIfBlank(process.env.NEXT_PUBLIC_VERCEL_ENV),
  NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: unsetIfBlank(
    process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL,
  ),
  NEXT_PUBLIC_SUPABASE_URL: unsetIfBlank(process.env.NEXT_PUBLIC_SUPABASE_URL),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: unsetIfBlank(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  NEXT_PUBLIC_STORAGE_SUPABASE_URL: unsetIfBlank(process.env.NEXT_PUBLIC_STORAGE_SUPABASE_URL),
  NEXT_PUBLIC_STORAGE_SUPABASE_ANON_KEY: unsetIfBlank(
    process.env.NEXT_PUBLIC_STORAGE_SUPABASE_ANON_KEY,
  ),
});

/** Where this build runs: `production` and `preview` on Vercel, `development` everywhere else. */
export const deploymentEnv = env.NEXT_PUBLIC_VERCEL_ENV ?? 'development';

/**
 * Canonical origin for metadata, the sitemap and structured data. Previews point
 * at production on purpose: they are noindex, and their canonicals should name
 * the real page.
 */
export const siteUrl = (
  env.NEXT_PUBLIC_SITE_URL ??
  (env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`
    : 'http://localhost:3000')
).replace(/\/$/, '');

/**
 * Supabase. Production sets the plain names by hand. Previews get theirs from
 * the Vercel Supabase connection, which prefixes every name with STORAGE_. The
 * plain names win, so a preview only uses its own database while Preview has
 * no plain values.
 */
export const supabaseUrl =
  env.NEXT_PUBLIC_SUPABASE_URL ?? env.NEXT_PUBLIC_STORAGE_SUPABASE_URL ?? '';
export const supabaseAnonKey =
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? env.NEXT_PUBLIC_STORAGE_SUPABASE_ANON_KEY ?? '';
