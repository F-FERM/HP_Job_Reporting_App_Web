"use client";

import { hasModuleAccess, useAuthSession } from "@/src/hooks/usePermissions";
import { IconSettings } from "@tabler/icons-react";
import { LogOut, Menu, User } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { InstallAppButton } from "@/src/components/pwa/InstallAppButton";
import Logo from "./Logo";
import {
  DASHBOARD_ITEM,
  hasNavItemAccess,
  isActive,
  SETTINGS_ITEMS,
} from "./NavConfig";

function MobileDashboardLink({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname() ?? "";
  const active = isActive(pathname, DASHBOARD_ITEM.url);
  const Icon = DASHBOARD_ITEM.icon;

  return (
    <Link
      href={DASHBOARD_ITEM.url}
      onClick={onNavigate}
      aria-label={DASHBOARD_ITEM.title}
      aria-current={active ? "page" : undefined}
      title={DASHBOARD_ITEM.title}
      className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-200 md:hidden ${
        active
          ? "bg-primary text-white"
          : "text-gray-600 hover:bg-primary hover:text-white"
      }`}
    >
      <Icon size={22} strokeWidth={1.8} />
    </Link>
  );
}

interface NavbarProps {
  title: ReactNode;
  userName?: string;
  userRole?: string;
  onLogout?: () => void;
  onOpenProfile?: () => void;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export default function Navbar({
  title,
  userName = "Name",
  userRole = "Owner",
  onLogout,
  onOpenProfile,
  sidebarOpen = false,
  onToggleSidebar,
}: NavbarProps) {
  const router = useRouter();
  const session = useAuthSession();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const visibleSettingsItems = useMemo(() => {
    if (!session.isLoaded) return [];
    return SETTINGS_ITEMS.filter((item) =>
      hasModuleAccess(session, item.module),
    );
  }, [session]);

  const canViewDashboard = useMemo(() => {
    if (!session.isLoaded) return false;
    return hasNavItemAccess(session, DASHBOARD_ITEM);
  }, [session]);

  // Close dropdowns on outside click / touch / Escape
  useEffect(() => {
    const onDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (settingsRef.current && !settingsRef.current.contains(t)) {
        setSettingsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(t)) {
        setProfileOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSettingsOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <header className="sticky top-0 z-20 flex min-h-[71px] w-full items-center gap-2 rounded-b-[10px] bg-white px-3 py-[10px] pt-[max(10px,env(safe-area-inset-top))] sm:gap-4 sm:px-[25px] print:hidden">
      {/* Tablet sidebar toggle (shown md to lg where sidebar is collapsible) */}
      {onToggleSidebar && (
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          aria-expanded={sidebarOpen}
          className="hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-600 transition-colors duration-200 hover:bg-primary hover:text-white md:flex lg:hidden"
        >
          <Menu size={22} />
        </button>
      )}

      {/* Logo on tablets (hidden on phones to give title space, and on lg+ where sidebar stays open) */}
      <div className="hidden shrink-0 sm:block lg:hidden">
        <Logo height={28} />
      </div>

      <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold uppercase tracking-wide text-black sm:flex-none sm:text-xl md:mr-4">
        {title}
      </h1>

      {/* Right: Install App, Dashboard (mobile), Settings, and Profile */}
      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-5 md:gap-8">
        <InstallAppButton variant="navbar" />

        {/* Dashboard shortcut (mobile only, near Settings) */}
        {canViewDashboard && (
          <Suspense fallback={null}>
            <MobileDashboardLink
              onNavigate={() => {
                setSettingsOpen(false);
                setProfileOpen(false);
              }}
            />
          </Suspense>
        )}

        {/* Settings */}
        {visibleSettingsItems.length > 0 && (
          <div className="relative" ref={settingsRef}>
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 transition-colors duration-200 hover:bg-primary hover:text-white"
              onClick={() => {
                setSettingsOpen((p) => !p);
                setProfileOpen(false);
              }}
              aria-label="Settings"
              aria-haspopup="menu"
              aria-expanded={settingsOpen}
            >
              <IconSettings size={24} className="cursor-pointer" />
            </button>

            {settingsOpen && (
              <div
                role="menu"
                aria-label="Settings"
                // Narrower panel: 176px on phones, 192px from sm up, never wider than the screen
                className="absolute right-0 top-full z-50 mt-2 w-[176px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-gray-100 bg-white py-1.5 shadow-xl sm:w-[192px]"
              >
                <p className="px-3 pb-1.5 pt-1 text-xs font-semibold text-gray-400">
                  Settings
                </p>

                {/* Scrolls inside the panel if the list is taller than the screen */}
                <div className="flex max-h-[min(400px,70dvh)] flex-col overflow-y-auto overscroll-contain px-1.5">
                  {visibleSettingsItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        role="menuitem"
                        title={item.title}
                        onClick={() => {
                          router.push(item.url);
                          setSettingsOpen(false);
                        }}
                        // taller rows on phones = easier to tap
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-gray-700 transition-colors duration-150 hover:bg-[#0E54C1] hover:text-white focus-visible:bg-[#0E54C1] focus-visible:text-white focus-visible:outline-none sm:py-2"
                      >
                        <Icon size={18} strokeWidth={1.5} className="shrink-0" />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">
                          {item.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Profile pill */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            aria-label="Profile menu"
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            onClick={() => {
              setProfileOpen((p) => !p);
              setSettingsOpen(false);
            }}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-transparent bg-white p-0 transition-all duration-200 hover:border-primary sm:gap-[10px] sm:border-[#E5E5E5] sm:p-[6px] sm:pr-2 sm:shadow-[0_2px_12px_0_rgba(0,0,0,0.10)] sm:hover:shadow-md"
          >
            {/* Name + role: hidden on phones so only the avatar shows */}
            <div className="hidden flex-col gap-[2px] pl-3 text-left sm:flex">
              <p className="max-w-[120px] truncate text-[13px] font-bold uppercase leading-none tracking-[0.02em] text-gray-900 md:max-w-[180px] md:text-[15px]">
                {userName}
              </p>
              <p className="max-w-[120px] truncate text-[11px] font-normal capitalize leading-none text-gray-400 md:max-w-[180px] md:text-[13px]">
                {userRole}
              </p>
            </div>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary sm:h-10 sm:w-10">
              <User size={20} color="#FFFFFF" strokeWidth={1.8} />
            </div>
          </button>

          {profileOpen && (
            <div
              role="menu"
              aria-label="Profile"
              className="absolute right-0 top-full z-50 mt-2 min-w-[160px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-gray-100 bg-white py-2 shadow-xl"
            >
              {/* Name/role shown here on phones, where the pill hides them */}
              <div className="mb-1 border-b border-gray-100 px-4 pb-2 sm:hidden">
                <p className="truncate text-sm font-bold uppercase text-gray-900">
                  {userName}
                </p>
                <p className="truncate text-xs capitalize text-gray-400">
                  {userRole}
                </p>
              </div>

              {/* <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onOpenProfile?.();
                }}
                className="flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-sm text-gray-700 transition-colors duration-150 hover:bg-[#0d85cc] hover:text-white"
              >
                <User size={16} />
                <span>Profile</span>
              </button> */}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout?.();
                }}
                className="mt-1 flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-sm text-red-500 transition-colors duration-150 hover:bg-red-50"
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}