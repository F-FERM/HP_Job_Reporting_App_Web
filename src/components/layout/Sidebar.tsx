"use client";

import Logo from "./Logo";
import SidebarNav from "./SidebarNav";

interface SidebarProps {
  pathname: string;
  /** Optional. Defaults to true (always expanded). */
  expanded?: boolean;
}

export default function Sidebar({ pathname, expanded = true }: SidebarProps) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-gray-100 bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] transition-[width] duration-200 ease-out md:flex print:hidden ${
        expanded ? "w-[244px]" : "w-[68px]"
      }`}
    >
      {/* Logo: centered, not clickable */}
      <div className="flex h-[72px] shrink-0 items-center justify-center px-3">
        <Logo height={expanded ? 44 : 32} />
      </div>

      <SidebarNav pathname={pathname} showLabels={expanded} />
    </aside>
  );
}