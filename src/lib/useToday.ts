"use client";

import { useSyncExternalStore } from "react";
import { todayISO } from "./format";

function subscribe(listener: () => void) {
  const timer = setInterval(listener, 60_000);
  document.addEventListener("visibilitychange", listener);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", listener);
  };
}

/**
 * Bugünün tarihi (YYYY-MM-DD). Uygulama açık kalırken gün veya ay değişirse
 * bileşen yeniden çizilir. Sunucuda ve hidrasyon sırasında null döner.
 */
export function useToday(): string | null {
  return useSyncExternalStore<string | null>(subscribe, todayISO, () => null);
}
