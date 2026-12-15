"use client";

import { hasModuleAccess, useAuthSession } from "@/src/hooks/usePermissions";
import Link from "next/link";
import { useMemo } from "react";
import { ALL_ITEMS, DASHBOARD_ITEM, isActive } from "./NavConfig";

interface MobileSidebarProps {
  pathname: string;
}

export default function MobileSidebar({ pathname }: MobileSidebarProps) {
  const session = useAuthSession();

  const visibleItems = useMemo(() => {
    if (!session.isLoaded) return [];
    // Dashboard lives in the top Navbar near Settings on mobile to avoid bottom nav crowding
    return ALL_ITEMS.filter(
      (item) =>
        item.url !== DASHBOARD_ITEM.url &&
        hasModuleAccess(session, item.module),
    );
  }, [session]);

  if (visibleItems.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-2 pt-2 pr-[max(8px,env(safe-area-inset-right))] pb-[max(10px,env(safe-area-inset-bottom))] pl-[max(8px,env(safe-area-inset-left))] md:hidden print:hidden"
    >
      <div className="pointer-events-auto mx-auto flex w-full max-w-lg items-stretch justify-center gap-1.5">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.url);

          return (
            <Link
              key={item.url}
              href={item.url}
              aria-current={active ? "page" : undefined}
              className={`group relative flex min-h-[64px] min-w-0 max-w-[84px] flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl border px-1 py-2 outline-none transition-all duration-200 active:scale-90 focus-visible:ring-2 focus-visible:ring-primary/40 ${
                active
                  ? "-translate-y-1 border-primary bg-primary text-white shadow-[0_8px_20px_rgba(14,84,193,0.35)]"
                  : "border-black/[0.06] bg-white/80 text-[#5F6368] shadow-[0_2px_10px_rgba(0,0,0,0.08)] backdrop-blur-md hover:border-primary/40 hover:text-primary"
              }`}
            >
              <Icon
                size={21}
                strokeWidth={active ? 2.3 : 1.8}
                className="shrink-0 transition-transform duration-200 group-hover:scale-110"
              />

              {/* Full label: no ellipsis, wraps to 2 lines only if needed */}
              <span
                className={`w-full whitespace-normal break-words text-center text-[10px] leading-[1.15] tracking-tight ${
                  active ? "font-semibold" : "font-medium"
                }`}
              >
                {item.title}
              </span>

              {/* Small dot under the active box */}
              {active && (
                <span className="absolute -bottom-2 h-1 w-1 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}