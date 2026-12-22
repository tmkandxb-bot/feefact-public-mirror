"use client";

import { useEffect } from "react";
import { trackFunnelEvent } from "../../lib/funnel";

export function FunnelTracker() {
  useEffect(() => {
    trackFunnelEvent("visit");
  }, []);
  return null;
}
