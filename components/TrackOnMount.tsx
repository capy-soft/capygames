"use client";

import { useEffect } from "react";
import { trackEvent, type ClientEvent } from "@/lib/analytics";

export default function TrackOnMount({ event, props }: { event: ClientEvent; props?: Record<string, string | number | boolean | null> }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { trackEvent(event, props); }, []);
  return null;
}
