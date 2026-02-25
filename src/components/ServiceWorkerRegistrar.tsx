"use client";

import { useEffect } from "react";

/** Registers the PWA service worker. Silently does nothing if SW is unsupported. */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // SW registration failure is non-fatal — app works without it
      });
    }
  }, []);

  return null;
}
