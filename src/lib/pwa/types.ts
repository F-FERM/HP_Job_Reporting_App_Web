export type InstallOutcome = "accepted" | "dismissed";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: InstallOutcome;
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export type NotificationPermissionState =
  | NotificationPermission
  | "unsupported";

export interface PushSubscriptionPayload {
  endpoint: string;
  expirationTime: number | null;
  keys: {
    p256dh?: string;
    auth?: string;
  };
}

export interface PwaInstallState {
  canInstall: boolean;
  isInstalled: boolean;
  isStandalone: boolean;
  isIOS: boolean;
  isInstalling: boolean;
  promptInstall: () => Promise<InstallOutcome | "ios-instructions" | "unavailable">;
}

export interface PwaContextValue extends PwaInstallState {
  isOnline: boolean;
  isUpdateAvailable: boolean;
  applyUpdate: () => void;
}
