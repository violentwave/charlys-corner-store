"use client";

import { useEffect } from "react";

/**
 * "Hold the header compact" (P53-1 fix): while a screen pins content under the header (the
 * builder's fixed canvas on phone step 3), the header must keep ONE height. Otherwise the
 * show-on-scroll-up page row and the status strip change --header-h with every scroll
 * direction change and push the pinned canvas over the panel below it.
 * The header listens for this event; the flag is ref-counted so nested users are safe.
 */
export const HEADER_COMPACT_EVENT = "header:compact";

let holds = 0;

export function headerCompactHeld(): boolean {
  return holds > 0;
}

export function useHoldHeaderCompact(active: boolean) {
  useEffect(() => {
    if (!active) return;
    holds += 1;
    window.dispatchEvent(new Event(HEADER_COMPACT_EVENT));
    return () => {
      holds -= 1;
      window.dispatchEvent(new Event(HEADER_COMPACT_EVENT));
    };
  }, [active]);
}
