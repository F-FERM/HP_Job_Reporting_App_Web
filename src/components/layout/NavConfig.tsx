import {
  BarChart3,
  ClipboardList,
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
}

export interface NavSection {
  label: string;
  items: NavItem[];
}


export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Modules",
    items: [
       { title: "Customer", heading: "Customer", url: "/job-reporting/customer", icon: Users },
      { title: "Job Form", heading: "Job Form", url: "/job-form", icon: ClipboardList },
           { title: "Job Names", heading: "Job Names", url: "/job-names", icon: User },
                      { title: "Location", heading: "Location", url: "/location", icon: LocateFixedIcon },

      { title: "Reports", heading: "Reports", url: "/reports", icon: BarChart3 },
     
    ],
  },
];

export const ALL_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);


export const SETTINGS_ITEMS: NavItem[] = [
  { title: "User Group", url: "/job-reporting/settings/user-group", icon: UserGroup },
  { title: "Users", url: "/job-reporting/settings/user-group", icon: Users },

];

export const isActive = (pathname: string, url: string) =>
  pathname === url || pathname.startsWith(url + "/");