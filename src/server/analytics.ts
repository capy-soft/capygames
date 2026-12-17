import { track } from '@vercel/analytics/server';

/** Custom Vercel Web Analytics events recorded on the server (webhooks, routes). */
export type ServerEvent =
  | 'signup_completed'
  | 'solve_recorded'
  | 'solve_rejected'
  | 'subscription_activated'
  | 'subscription_canceled'
  | 'archive_blocked';

export async function trackServer(
  name: ServerEvent,
  props?: Record<string, string | number | boolean | null>,
) {
  try {
    await track(name, props);
  } catch {
    // never fail a request because analytics did
  }
}
