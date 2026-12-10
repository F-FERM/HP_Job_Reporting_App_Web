"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface ServiceWorkerState {
  registration: ServiceWorkerRegistration | null;
  isUpdateAvailable: boolean;
  applyUpdate: () => void;
}

/**
 * Registers /sw.js, checks for updates on focus/visibility, and exposes
 * a controlled update trigger via SKIP_WAITING.
 */
export function useServiceWorker(): ServiceWorkerState {
  const [registration, setRegistration] =
    useState<ServiceWorkerRegistration | null>(null);
  const [isUpdateAvailable, setIsUpdateAvailable] = useState<boolean>(false);
  const refreshingRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    let isMounted = true;
    let currentRegistration: ServiceWorkerRegistration | undefined;

    const handleControllerChange = () => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      window.location.reload();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && currentRegistration) {
        currentRegistration.update().catch(() => {
          // Ignore transient offline update check errors
        });
      }
    };

    const register = async () => {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });

        if (!isMounted) return;
        currentRegistration = reg;
        setRegistration(reg);

        if (reg.waiting && navigator.serviceWorker.controller) {
          setIsUpdateAvailable(true);
        }

        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          if (!installing) return;

          installing.addEventListener("statechange", () => {
            if (
              installing.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              setIsUpdateAvailable(true);
            }
          });
        });
      } catch (error) {
        console.error("Service worker registration failed:", error);
      }
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      handleControllerChange
    );
    document.addEventListener("visibilitychange", handleVisibilityChange);

    void register();

    return () => {
      isMounted = false;
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange
      );
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    if (!registration?.waiting) return;
    registration.waiting.postMessage({ type: "SKIP_WAITING" });
    setIsUpdateAvailable(false);
  }, [registration]);

  return {
    registration,
    isUpdateAvailable,
    applyUpdate,
  };
}
