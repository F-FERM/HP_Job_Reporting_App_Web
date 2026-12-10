"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type {
  BeforeInstallPromptEvent,
  InstallOutcome,
  PwaInstallState,
} from "@/src/lib/pwa/types";

const noopSubscribe = () => () => {};

function getIOSSnapshot(): boolean {
  const ua = window.navigator.userAgent;
  const isClassicIOS = /iPad|iPhone|iPod/.test(ua);
  const isIPadOS =
    window.navigator.platform === "MacIntel" &&
    window.navigator.maxTouchPoints > 1;
  const isMSStream = "MSStream" in window;
  return (isClassicIOS || isIPadOS) && !isMSStream;
}

function subscribeStandalone(callback: () => void): () => void {
  const mediaQuery = window.matchMedia("(display-mode: standalone)");
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getStandaloneSnapshot(): boolean {
  const mediaStandalone = window.matchMedia(
    "(display-mode: standalone)"
  ).matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true;
  return mediaStandalone || iosStandalone;
}

function getFalseServerSnapshot(): boolean {
  return false;
}

/**
 * Manages PWA installation state across Chromium (beforeinstallprompt) and iOS Safari.
 */
export function useInstallPrompt(): PwaInstallState {
  const isIOS = useSyncExternalStore(
    noopSubscribe,
    getIOSSnapshot,
    getFalseServerSnapshot
  );
  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    getFalseServerSnapshot
  );

  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [appInstalledEvent, setAppInstalledEvent] = useState<boolean>(false);
  const [isInstalling, setIsInstalling] = useState<boolean>(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setAppInstalledEvent(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const isInstalled = isStandalone || appInstalledEvent;

  const promptInstall = useCallback(async (): Promise<
    InstallOutcome | "ios-instructions" | "unavailable"
  > => {
    if (isInstalled) {
      return "unavailable";
    }

    if (deferredPrompt) {
      setIsInstalling(true);
      try {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          setAppInstalledEvent(true);
        }
        setDeferredPrompt(null);
        return outcome;
      } finally {
        setIsInstalling(false);
      }
    }

    if (isIOS) {
      return "ios-instructions";
    }

    return "unavailable";
  }, [deferredPrompt, isIOS, isInstalled]);

  const canInstall = !isInstalled && (Boolean(deferredPrompt) || isIOS);

  return {
    canInstall,
    isInstalled,
    isStandalone,
    isIOS,
    isInstalling,
    promptInstall,
  };
}
