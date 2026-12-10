"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  getExistingPushSubscription,
  getNotificationPermission,
  isPushSupported,
  subscribeToPushNotifications,
  unsubscribeFromPushNotifications,
} from "@/src/lib/pwa/push";
import type { NotificationPermissionState } from "@/src/lib/pwa/types";

export interface UsePushNotificationsResult {
  isSupported: boolean;
  permission: NotificationPermissionState;
  isSubscribed: boolean;
  isLoading: boolean;
  enableNotifications: () => Promise<boolean>;
  disableNotifications: () => Promise<boolean>;
}

const noopSubscribe = () => () => {};
const getServerSupported = () => false;

/**
 * Provides opt-in Web Push Notification state without prompting automatically on mount.
 */
export function usePushNotifications(): UsePushNotificationsResult {
  const isSupported = useSyncExternalStore(
    noopSubscribe,
    isPushSupported,
    getServerSupported
  );
  const [permissionOverride, setPermissionOverride] =
    useState<NotificationPermissionState | null>(null);
  const [isSubscribed, setIsSubscribed] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const initialPermission = useSyncExternalStore(
    noopSubscribe,
    getNotificationPermission,
    (): NotificationPermissionState => "unsupported"
  );

  const permission = permissionOverride ?? initialPermission;

  useEffect(() => {
    if (!isSupported) return;
    let active = true;

    void getExistingPushSubscription().then((sub) => {
      if (active) {
        setIsSubscribed(Boolean(sub));
      }
    });

    return () => {
      active = false;
    };
  }, [isSupported]);

  const enableNotifications = useCallback(async (): Promise<boolean> => {
    if (!isPushSupported()) return false;
    setIsLoading(true);
    try {
      const subscription = await subscribeToPushNotifications();
      setPermissionOverride(getNotificationPermission());
      const subscribed = Boolean(subscription);
      setIsSubscribed(subscribed);
      return subscribed;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const disableNotifications = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    try {
      const ok = await unsubscribeFromPushNotifications();
      if (ok) {
        setIsSubscribed(false);
      }
      return ok;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    enableNotifications,
    disableNotifications,
  };
}
