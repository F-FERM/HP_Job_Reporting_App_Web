import { LocalStorage } from "@/src/utility/localStorage";

export const PERMISSIONS_REFRESH_EVENT = "permissions-refresh";

export function dispatchPermissionsRefresh() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PERMISSIONS_REFRESH_EVENT));
  }
}

export function persistAuthSession(
  accessToken: string,
  refreshToken?: string,
) {
  LocalStorage.setItem("access_token", accessToken);
  if (refreshToken) {
    LocalStorage.setItem("refreshToken", refreshToken);
  }
  dispatchPermissionsRefresh();
}

export function clearAuthSession() {
  LocalStorage.removeItem("access_token");
  LocalStorage.removeItem("refreshToken");
  dispatchPermissionsRefresh();
}
