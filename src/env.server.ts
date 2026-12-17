import { z } from 'zod';

import { unsetIfBlank } from '@/env';

if (typeof window !== 'undefined') {
  throw new Error('env.server.ts holds secrets and must never reach the browser.');
}

/**
 * Server-only environment, validated once at import. Every value is optional:
 * the route that needs one answers with a clear error when it is missing, so a
 * preview without Stripe still serves the puzzles.
 */
const schema = z.object({
  NEXT_RUNTIME: z.enum(['nodejs', 'edge']).optional(),
  VERCEL_ENV: z.enum(['production', 'preview', 'development']).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  STORAGE_SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PRICE_MONTHLY: z.string().optional(),
  STRIPE_PRICE_YEARLY: z.string().optional(),
  CRON_SECRET: z.string().optional(),
});

export const serverEnv = schema.parse({
  NEXT_RUNTIME: unsetIfBlank(process.env.NEXT_RUNTIME),
  VERCEL_ENV: unsetIfBlank(process.env.VERCEL_ENV),
  SUPABASE_SERVICE_ROLE_KEY: unsetIfBlank(process.env.SUPABASE_SERVICE_ROLE_KEY),
  STORAGE_SUPABASE_SERVICE_ROLE_KEY: unsetIfBlank(process.env.STORAGE_SUPABASE_SERVICE_ROLE_KEY),
  STRIPE_SECRET_KEY: unsetIfBlank(process.env.STRIPE_SECRET_KEY),
  STRIPE_WEBHOOK_SECRET: unsetIfBlank(process.env.STRIPE_WEBHOOK_SECRET),
  STRIPE_PRICE_MONTHLY: unsetIfBlank(process.env.STRIPE_PRICE_MONTHLY),
  STRIPE_PRICE_YEARLY: unsetIfBlank(process.env.STRIPE_PRICE_YEARLY),
  CRON_SECRET: unsetIfBlank(process.env.CRON_SECRET),
});

/** The service role key, from the plain name or the Vercel connection's STORAGE_ name. */
export const supabaseServiceRoleKey =
  serverEnv.SUPABASE_SERVICE_ROLE_KEY ?? serverEnv.STORAGE_SUPABASE_SERVICE_ROLE_KEY ?? '';
