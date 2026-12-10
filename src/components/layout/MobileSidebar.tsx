"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import Logo from "./Logo";
import SidebarNav from "./SidebarNav";

interface MobileSidebarProps {
  pathname: string;
  open: boolean;
  onClose: () => void;
}

export default function MobileSidebar({
  pathname,
  open,
  onClose,
}: MobileSidebarProps) {
  // Close on route change
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Close the drawer if the screen grows to desktop size
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const handle = (e: MediaQueryListEvent) => e.matches && onClose();
    mq.addEventListener("change", handle);
    return () => mq.removeEventListener("change", handle);
  }, [onClose]);

  // Escape to close + lock page scroll while open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return (
    <div className="md:hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        aria-hidden={!open}
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[280px] max-w-[85vw] flex-col bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] shadow-xl transition-[transform,visibility] duration-200 ease-out ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        {/* Header: logo centered, close button pinned right */}
        <div className="relative flex h-[64px] shrink-0 items-center justify-center px-12">
          <Logo height={40} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-gray-600 transition-colors hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <SidebarNav pathname={pathname} showLabels onNavigate={onClose} />
      </aside>
    </div>
  );
}