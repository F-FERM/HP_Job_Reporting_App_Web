"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import Logo from "./Logo";
import SidebarNav from "./SidebarNav";

interface SidebarProps {
  pathname: string;
  /** Optional. Defaults to true (always expanded). */
  expanded?: boolean;
  /** Tablet drawer open state (md to lg). Desktop (lg+) stays open. */
  tabletOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({
  pathname,
  expanded = true,
  tabletOpen = false,
  onClose,
}: SidebarProps) {
  useEffect(() => {
    if (!tabletOpen || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [tabletOpen, onClose]);

  return (
    <>
      {tabletOpen && onClose && (
        <div
          className="fixed inset-0 z-30 hidden bg-black/40 backdrop-blur-[1px] md:block lg:hidden print:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        suppressHydrationWarning
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-gray-100 bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] transition-[width,transform] duration-200 ease-out md:flex print:hidden ${
          expanded ? "w-[244px]" : "w-[68px]"
        } ${
          tabletOpen
            ? "visible translate-x-0 pointer-events-auto shadow-xl lg:shadow-none"
            : "invisible -translate-x-full pointer-events-none lg:visible lg:translate-x-0 lg:pointer-events-auto"
        }`}
      >
        {/* Logo + close button on tablet */}
        <div className="relative flex h-[72px] shrink-0 items-center justify-center px-3">
          <Logo height={expanded ? 44 : 32} />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="absolute right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 lg:hidden"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <SidebarNav pathname={pathname} showLabels={expanded} onNavigate={onClose} />
      </aside>
    </>
  );
}