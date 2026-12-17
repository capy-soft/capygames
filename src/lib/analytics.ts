'use client';

import { track } from '@vercel/analytics';

/**
 * Custom Vercel Web Analytics events (client side). Names are the contract with
 * the dashboard — keep them stable and documented in docs/analytics.md.
 */
export type ClientEvent =
  | 'signup_submitted'
  | 'signup_email_sent'
  | 'oauth_started'
  | 'login_succeeded'
  | 'login_failed'
  | 'username_chosen'
  | 'password_reset_requested'
  | 'password_reset_completed'
  | 'signed_out'
  | 'game_started'
  | 'game_solved'
  | 'game_solve_failed'
  | 'nudge_shown'
  | 'nudge_clicked'
  | 'archive_locked_viewed'
  | 'upgrade_viewed'
  | 'checkout_started'
  | 'billing_portal_opened';

type Props = Record<string, string | number | boolean | null>;

export function trackEvent(name: ClientEvent, props?: Props) {
  try {
    track(name, props);
  } catch {
    // analytics must never break the app
  }
}
