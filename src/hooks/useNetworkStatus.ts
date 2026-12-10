"use client";

import { onlineManager } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";

export interface NetworkStatus {
  isOnline: boolean;
}

function subscribeToNetwork(callback: () => void): () => void {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getNetworkSnapshot(): boolean {
  return navigator.onLine;
}

function getNetworkServerSnapshot(): boolean {
  return true;
}

/**
 * Tracks browser online/offline state in an SSR-safe way and keeps
 * TanStack Query's onlineManager synchronized.
 */
export function useNetworkStatus(): NetworkStatus {
  const isOnline = useSyncExternalStore(
    subscribeToNetwork,
    getNetworkSnapshot,
    getNetworkServerSnapshot
  );

  useEffect(() => {
    onlineManager.setOnline(isOnline);
  }, [isOnline]);

  return { isOnline };
}
