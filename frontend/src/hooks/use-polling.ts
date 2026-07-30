"use client";

import { useEffect, useRef, useState, useCallback } from "react";

interface UsePollingOptions {
  intervalMs: number;
  enabled?: boolean;
  immediate?: boolean;
}

export function usePolling(
  fn: () => Promise<void>,
  options: UsePollingOptions = { intervalMs: 30000, enabled: true, immediate: false },
) {
  const { intervalMs, enabled = true, immediate = false } = options;
  const fnRef = useRef(fn);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  fnRef.current = fn;

  const refresh = useCallback(async () => {
    await fnRef.current();
    setLastUpdated(new Date());
  }, []);

  useEffect(() => {
    if (immediate) refresh();
  }, [immediate]);

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => refresh(), intervalMs);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [enabled, intervalMs]);

  return { refresh, lastUpdated };
}
