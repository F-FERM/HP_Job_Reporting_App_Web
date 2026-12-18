"use client";

import { useMemo, useSyncExternalStore } from "react";
import { jwtDecode } from "jwt-decode";
import { PERMISSIONS_REFRESH_EVENT } from "@/src/utility/persistAuthSession";

export const MODULES = {
  CUSTOMER: "CUSTOMER",
  JOB_ENTRY_FORM: "JOB_ENTRY_FORM",
  JOB_NAME: "JOB_NAME",
  LOCATION: "LOCATION",
  PRIVILEGE: "PRIVILEGE",
  REPORT: "REPORT",
  REPORT_BY_CUSTOMER: "REPORT_BY_CUSTOMER",
  REPORT_BY_LOCATION: "REPORT_BY_LOCATION",
  REPORT_BY_USER: "REPORT_BY_USER",
  REPORT_DAILY_TREND: "REPORT_DAILY_TREND",
  REPORT_FILTER_CUSTOMER: "REPORT_FILTER_CUSTOMER",
  REPORT_FILTER_DATE: "REPORT_FILTER_DATE",
  REPORT_FILTER_EXPORT: "REPORT_FILTER_EXPORT",
  REPORT_FILTER_JOB_CODE: "REPORT_FILTER_JOB_CODE",
  REPORT_FILTER_LOCATION: "REPORT_FILTER_LOCATION",
  REPORT_FILTER_LPO_NUMBER: "REPORT_FILTER_LPO_NUMBER",
  REPORT_FILTER_USER: "REPORT_FILTER_USER",
  REPORT_RECENT_ENTRIES: "REPORT_RECENT_ENTRIES",
  REPORT_SUMMARY: "REPORT_SUMMARY",
  USER: "USER",
} as const;

export type ModuleKey = (typeof MODULES)[keyof typeof MODULES] | (string & {});

export const DASHBOARD_MODULES: ModuleKey[] = [
  MODULES.REPORT_SUMMARY,
  MODULES.REPORT_DAILY_TREND,
  MODULES.REPORT_BY_LOCATION,
  MODULES.REPORT_BY_CUSTOMER,
  MODULES.REPORT_BY_USER,
  MODULES.REPORT_RECENT_ENTRIES,
];

export interface Permission {
  module?: string;
  subModule?: string;
  moduleId?: string;
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

export interface DecodedToken {
  username?: string;
  userId?: string;
  companyId?: string;
  email?: string;
  roles?: string[];
  modules?: string[];
  permissions?: Permission[];
  iat?: number;
  exp?: number;
}

export interface AuthSession {
  isLoaded: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  username: string;
  userId: string;
  companyId: string;
  email: string;
  roles: string[];
  modules: string[];
  permissions: Permission[];
}

export interface UsePermissionsResult extends Permission {
  isLoaded: boolean;
  isAdmin: boolean;
  hasAccess: boolean;
}

export const defaultPermissions: Permission = {
  canCreate: false,
  canRead: false,
  canUpdate: false,
  canDelete: false,
};

const ADMIN_PERMISSIONS: Permission = {
  canCreate: true,
  canRead: true,
  canUpdate: true,
  canDelete: true,
};

const SERVER_SESSION: AuthSession = {
  isLoaded: false,
  isAuthenticated: false,
  isAdmin: false,
  username: "",
  userId: "",
  companyId: "",
  email: "",
  roles: [],
  modules: [],
  permissions: [],
};

const EMPTY_CLIENT_SESSION: AuthSession = {
  ...SERVER_SESSION,
  isLoaded: true,
};

let cachedToken: string | null = null;
let cachedSession: AuthSession = EMPTY_CLIENT_SESSION;

function parseTokenToSession(token: string | null): AuthSession {
  if (!token) return EMPTY_CLIENT_SESSION;

  try {
    const decoded = jwtDecode<DecodedToken>(token);
    const roles = Array.isArray(decoded.roles) ? decoded.roles : [];
    const isAdmin = roles.some(
      (role) => typeof role === "string" && role.trim().toLowerCase() === "admin",
    );

    return {
      isLoaded: true,
      isAuthenticated: true,
      isAdmin,
      username: decoded.username ?? "",
      userId: decoded.userId ?? "",
      companyId: decoded.companyId ?? "",
      email: decoded.email ?? "",
      roles,
      modules: Array.isArray(decoded.modules) ? decoded.modules : [],
      permissions: Array.isArray(decoded.permissions) ? decoded.permissions : [],
    };
  } catch (error) {
    console.error("Failed to decode token for permissions", error);
    return EMPTY_CLIENT_SESSION;
  }
}

export function getAuthSessionSnapshot(): AuthSession {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("access_token") : null;

  if (token !== cachedToken) {
    cachedToken = token;
    cachedSession = parseTokenToSession(token);
  }

  return cachedSession;
}

function getServerSessionSnapshot(): AuthSession {
  return SERVER_SESSION;
}

function subscribeToSession(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === "access_token") {
      callback();
    }
  };

  window.addEventListener(PERMISSIONS_REFRESH_EVENT, callback);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(PERMISSIONS_REFRESH_EVENT, callback);
    window.removeEventListener("storage", handleStorage);
  };
}

export function useAuthSession(): AuthSession {
  return useSyncExternalStore(
    subscribeToSession,
    getAuthSessionSnapshot,
    getServerSessionSnapshot,
  );
}

export function resolveModulePermissions(
  session: AuthSession,
  moduleName: string,
): Permission {
  if (!session.isLoaded || !session.isAuthenticated) {
    return defaultPermissions;
  }

  if (session.isAdmin) {
    return ADMIN_PERMISSIONS;
  }

  const target = moduleName.trim().toUpperCase();
  const modPerm = session.permissions.find((p) => {
    const key = (p.module ?? p.subModule ?? "").trim().toUpperCase();
    return key === target;
  });

  if (modPerm) {
    return {
      module: modPerm.module,
      subModule: modPerm.subModule,
      moduleId: modPerm.moduleId,
      canCreate: modPerm.canCreate ?? false,
      canRead: modPerm.canRead ?? false,
      canUpdate: modPerm.canUpdate ?? false,
      canDelete: modPerm.canDelete ?? false,
    };
  }

  return defaultPermissions;
}

export function hasModuleAccess(
  session: AuthSession,
  moduleName: string,
): boolean {
  if (!session.isLoaded || !session.isAuthenticated) return false;
  if (session.isAdmin) return true;

  const perm = resolveModulePermissions(session, moduleName);
  return perm.canCreate || perm.canRead || perm.canUpdate || perm.canDelete;
}

export const usePermissions = (subModule: string): UsePermissionsResult => {
  const session = useAuthSession();

  return useMemo(() => {
    const perms = resolveModulePermissions(session, subModule);
    const hasAccess =
      session.isLoaded &&
      session.isAuthenticated &&
      (session.isAdmin ||
        perms.canCreate ||
        perms.canRead ||
        perms.canUpdate ||
        perms.canDelete);

    return {
      ...perms,
      isLoaded: session.isLoaded,
      isAdmin: session.isAdmin,
      hasAccess,
    };
  }, [session, subModule]);
};
