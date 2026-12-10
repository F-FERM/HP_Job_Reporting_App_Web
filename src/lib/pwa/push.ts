import axiosInstance from "@/src/service/axios";
import type {
  NotificationPermissionState,
  PushSubscriptionPayload,
} from "./types";

/**
 * Checks whether the current browser supports Web Push Notifications.
 */
export function isPushSupported(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

/**
 * Returns the current notification permission state without prompting the user.
 */
export function getNotificationPermission(): NotificationPermissionState {
  if (!isPushSupported()) return "unsupported";
  return Notification.permission;
}

/**
 * Requests notification permission. Must only be invoked from an explicit user action.
 */
export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isPushSupported()) return "unsupported";

  if (Notification.permission === "granted") {
    return "granted";
  }

  return Notification.requestPermission();
}

/**
 * Converts a base64url VAPID public key into a Uint8Array for PushManager.subscribe.
 */
export function urlBase64ToUint8Array(
  base64String: string
): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

/**
 * Returns the active PushSubscription if already subscribed, or null otherwise.
 */
export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;

  try {
    const registration = await navigator.serviceWorker.ready;
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

/**
 * Serializes a browser PushSubscription into a JSON-safe payload for backend APIs.
 */
export function serializePushSubscription(
  subscription: PushSubscription
): PushSubscriptionPayload {
  const json = subscription.toJSON();
  return {
    endpoint: subscription.endpoint,
    expirationTime: subscription.expirationTime,
    keys: {
      p256dh: json.keys?.p256dh,
      auth: json.keys?.auth,
    },
  };
}

/**
 * Subscribes the user to Web Push Notifications and optionally syncs the subscription
 * with the backend when NEXT_PUBLIC_PUSH_SUBSCRIBE_ENDPOINT is configured.
 */
export async function subscribeToPushNotifications(
  vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
): Promise<PushSubscription | null> {
  if (!isPushSupported() || !vapidPublicKey) {
    return null;
  }

  const permission = await requestNotificationPermission();
  if (permission !== "granted") {
    return null;
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    });
  }

  const subscribeEndpoint = process.env.NEXT_PUBLIC_PUSH_SUBSCRIBE_ENDPOINT;
  if (subscribeEndpoint) {
    await axiosInstance.post(
      subscribeEndpoint,
      serializePushSubscription(subscription)
    );
  }

  return subscription;
}

/**
 * Unsubscribes the user from Web Push Notifications and optionally notifies the backend
 * when NEXT_PUBLIC_PUSH_UNSUBSCRIBE_ENDPOINT is configured.
 */
export async function unsubscribeFromPushNotifications(): Promise<boolean> {
  const subscription = await getExistingPushSubscription();
  if (!subscription) return true;

  const unsubscribeEndpoint =
    process.env.NEXT_PUBLIC_PUSH_UNSUBSCRIBE_ENDPOINT;
  if (unsubscribeEndpoint) {
    await axiosInstance.post(unsubscribeEndpoint, {
      endpoint: subscription.endpoint,
    });
  }

  return subscription.unsubscribe();
}
