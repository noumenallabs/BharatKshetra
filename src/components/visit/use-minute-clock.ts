"use client";

import { useEffect, useState } from "react";

const ONE_MINUTE_MS = 60_000;

/**
 * Returns a Date that re-evaluates at every minute boundary on the client
 * so cached temple lists and detail views stay accurate across IST opening
 * and closing transitions without requiring a full page reload.
 */
export function useMinuteClock(overrideNow?: Date): Date {
  const [now, setNow] = useState<Date>(() => overrideNow ?? new Date());

  useEffect(() => {
    if (overrideNow) {
      return;
    }

    let intervalId: ReturnType<typeof setInterval> | null = null;
    const sync = () => setNow(new Date());

    // Align the first tick to the next exact minute boundary, then tick every 60s.
    const msUntilNextMinute = ONE_MINUTE_MS - (Date.now() % ONE_MINUTE_MS);
    const timeoutId = setTimeout(() => {
      sync();
      intervalId = setInterval(sync, ONE_MINUTE_MS);
    }, msUntilNextMinute);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId !== null) clearInterval(intervalId);
    };
  }, [overrideNow]);

  return overrideNow ?? now;
}
