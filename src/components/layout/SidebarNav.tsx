"use client";

import { hasModuleAccess, useAuthSession } from "@/src/hooks/usePermissions";
import Link from "next/link";
import { useMemo } from "react";
import { isActive, NAV_SECTIONS, NavItem } from "./NavConfig";

function SidebarLink({
  item,
  active,
  showLabel,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  showLabel: boolean;
  onClick?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.url}
      onClick={onClick}
      title={showLabel ? undefined : item.title}
      aria-label={item.title}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-[40px] w-full items-center gap-3 overflow-hidden rounded-md border text-base font-normal transition-colors ${
        showLabel ? "px-3" : "justify-center px-0"
      } ${
        active
          ? "border-primary bg-primary text-white"
          : "border-transparent text-gray-700 hover:border-primary hover:bg-primary hover:text-white"
      }`}
    >
      <Icon size={20} strokeWidth={1.8} className="shrink-0" />
      {showLabel && (
        <span className="truncate whitespace-nowrap">{item.title}</span>
      )}
    </Link>
  );
}

export default function SidebarNav({
  pathname,
  showLabels,
  onNavigate,
}: {
  pathname: string;
  showLabels: boolean;
  onNavigate?: () => void;
}) {
  const session = useAuthSession();

  const visibleSections = useMemo(() => {
    if (!session.isLoaded) return [];
    return NAV_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter((item) =>
        hasModuleAccess(session, item.module),
      ),
    })).filter((section) => section.items.length > 0);
  }, [session]);

  return (
    <nav
      className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden px-3 pb-4 [scrollbar-width:thin]"
      aria-label="Main navigation"
    >
      {visibleSections.map((section, i) => (
        <div key={section.label} className="flex flex-col gap-1">
          {showLabels ? (
            <p
              className={`mb-1.5 px-3 text-xs font-semibold uppercase leading-none tracking-wide text-[#8F8F8F] ${
                i === 0 ? "" : "mt-4"
              }`}
            >
              {section.label}
            </p>
          ) : (
            i > 0 && <div className="mx-2 my-2 h-px bg-black/10" />
          )}

          {section.items.map((item) => (
            <SidebarLink
              key={item.url}
              item={item}
              active={isActive(pathname, item.url)}
              showLabel={showLabels}
              onClick={onNavigate}
            />
          ))}
        </div>
      ))}
    </nav>
  );
}