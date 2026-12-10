"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { useInstallPrompt } from "@/src/hooks/useInstallPrompt";
import { useNetworkStatus } from "@/src/hooks/useNetworkStatus";
import { useServiceWorker } from "@/src/hooks/useServiceWorker";
import type { PwaContextValue } from "@/src/lib/pwa/types";
import { OfflineBanner } from "./OfflineBanner";

const defaultPwaContext: PwaContextValue = {
  canInstall: false,
  isInstalled: false,
  isStandalone: false,
  isIOS: false,
  isInstalling: false,
  promptInstall: async () => "unavailable",
  isOnline: true,
  isUpdateAvailable: false,
  applyUpdate: () => {},
};

const PwaContext = createContext<PwaContextValue>(defaultPwaContext);

export function usePwa(): PwaContextValue {
  return useContext(PwaContext);
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const { isOnline } = useNetworkStatus();
  const { isUpdateAvailable, applyUpdate } = useServiceWorker();
  const installState = useInstallPrompt();

  const previousOnlineRef = useRef<boolean | null>(null);
  const updateToastShownRef = useRef<boolean>(false);

  // Notify user on connectivity transitions
  useEffect(() => {
    if (previousOnlineRef.current === null) {
      previousOnlineRef.current = isOnline;
      if (!isOnline) {
        toast.warning("You are offline. Some features require internet access.", {
          id: "pwa-network-status",
        });
      }
      return;
    }

    if (previousOnlineRef.current !== isOnline) {
      previousOnlineRef.current = isOnline;
      if (!isOnline) {
        toast.warning("Connection lost. You are currently offline.", {
          id: "pwa-network-status",
        });
      } else {
        toast.success("Back online. Connection restored.", {
          id: "pwa-network-status",
        });
      }
    }
  }, [isOnline]);

  // Prompt user cleanly when a new Service Worker version is waiting
  useEffect(() => {
    if (!isUpdateAvailable || updateToastShownRef.current) return;
    updateToastShownRef.current = true;

    toast.info("A new version of HP Job Reporting is available.", {
      id: "pwa-sw-update",
      duration: Infinity,
      action: {
        label: "Refresh",
        onClick: () => applyUpdate(),
      },
    });
  }, [isUpdateAvailable, applyUpdate]);

  const value = useMemo<PwaContextValue>(
    () => ({
      ...installState,
      isOnline,
      isUpdateAvailable,
      applyUpdate,
    }),
    [installState, isOnline, isUpdateAvailable, applyUpdate]
  );

  return (
    <PwaContext.Provider value={value}>
      <OfflineBanner isOnline={isOnline} />
      {children}
    </PwaContext.Provider>
  );
}
