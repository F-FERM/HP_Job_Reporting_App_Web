import {
  AuthSession,
  DASHBOARD_MODULES,
  hasModuleAccess,
  MODULES,
  ModuleKey,
} from "@/src/hooks/usePermissions";
import {
  BarChart3,
  BriefcaseBusiness,
  ClipboardList,
  LayoutDashboard,
  LocateFixedIcon,
  User,
  UserGroup,
  Users,
  type LucideIcon
} from "lucide-react";

export interface NavItem {
  title: string;
  heading?: string;
  url: string;
  icon: LucideIcon;
  module: ModuleKey;
  anyOfModules?: ModuleKey[];
}

export interface NavSection {
  label: string;
  items: NavItem[];
}


export const DASHBOARD_ITEM: NavItem = {
  title: "Dashboard",
  heading: "Dashboard",
  url: "/job-reporting/dashboard",
  icon: LayoutDashboard,
  module: MODULES.REPORT,
  anyOfModules: DASHBOARD_MODULES,
};

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Modules",
    items: [
      DASHBOARD_ITEM,
      { title: "Customer", heading: "Customer", url: "/job-reporting/customer", icon: Users, module: MODULES.CUSTOMER },
      { title: "Job Names", heading: "Job Names", url: "/job-reporting/job-name", icon: BriefcaseBusiness, module: MODULES.JOB_NAME },
      { title: "Location", heading: "Location", url: "/job-reporting/location", icon: LocateFixedIcon, module: MODULES.LOCATION },
      { title: "Job Form", heading: "Job Form", url: "/job-reporting/job-entry", icon: ClipboardList, module: MODULES.JOB_ENTRY_FORM },
      { title: "Reports", heading: "Reports", url: "/job-reporting/reports", icon: BarChart3, module: MODULES.REPORT },
    ],
  },
];

export const ALL_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);


export const SETTINGS_ITEMS: NavItem[] = [
  { title: "User Group", url: "/job-reporting/settings/user-group", icon: UserGroup, module: MODULES.PRIVILEGE },
  { title: "Users", url: "/job-reporting/settings/user", icon: Users, module: MODULES.USER },
];

export const isActive = (pathname: string, url: string) =>
  pathname === url || pathname.startsWith(url + "/");

export const hasNavItemAccess = (
  session: AuthSession,
  item: NavItem,
): boolean => {
  if (item.anyOfModules && item.anyOfModules.length > 0) {
    return item.anyOfModules.some((m) => hasModuleAccess(session, m));
  }
  return hasModuleAccess(session, item.module);
};

export const getDefaultAuthorizedRoute = (
  session: AuthSession,
): string | null => {
  const candidates = [...ALL_ITEMS, ...SETTINGS_ITEMS];
  const match = candidates.find((item) => hasNavItemAccess(session, item));
  return match?.url ?? null;
};