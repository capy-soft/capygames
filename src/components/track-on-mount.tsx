'use client';

import { useEffect } from 'react';

import { type ClientEvent, trackEvent } from '@/lib/analytics';

export function TrackOnMount({
  event,
  props,
}: {
  event: ClientEvent;
  props?: Record<string, string | number | boolean | null>;
}) {
  useEffect(() => {
    trackEvent(event, props);
    // Fires once per mount, whatever the props do afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
