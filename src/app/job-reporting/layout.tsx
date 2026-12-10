"use client";

import MobileSidebar from "@/src/components/layout/MobileSidebar";
import Navbar from "@/src/components/layout/Navbar";
import { ALL_ITEMS, isActive } from "@/src/components/layout/NavConfig";
import Sidebar from "@/src/components/layout/Sidebar";
import { useAuthSession } from "@/src/hooks/usePermissions";
import { clearAuthSession } from "@/src/utility/persistAuthSession";
import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import React, { Suspense, useCallback, useState } from "react";

function SidebarWithPath() {
  const pathname = usePathname() ?? "";
  return <Sidebar pathname={pathname} />;
}

function MobileSidebarWithPath({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname() ?? "";
  return <MobileSidebar pathname={pathname} open={open} onClose={onClose} />;
}

function NavbarTitle() {
  const pathname = usePathname() ?? "";
  const activeItem = ALL_ITEMS.find((i) => isActive(pathname, i.url));
  return <>{activeItem?.heading ?? activeItem?.title ?? ""}</>;
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useAuthSession();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const userName = session.isLoaded && session.username ? session.username : "User";
  const userRole =
    session.isLoaded && session.roles.length > 0 ? session.roles[0] : "User";

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const handleLogout = () => {
    clearAuthSession();
    queryClient.clear();
    router.push("/login");
    setIsProfileModalOpen(false);
  };


  return (
    <div className="min-h-screen bg-[#F6F8FA] ">
      {/* Desktop sidebar (hidden below md) */}
      <Suspense fallback={<Sidebar pathname="" />}>
        <SidebarWithPath />
      </Suspense>

      {/* Mobile drawer (hidden from md up) */}
      <Suspense fallback={null}>
        <MobileSidebarWithPath open={mobileOpen} onClose={closeMobile} />
      </Suspense>

      {/* Content area: offset by the sidebar width on md+ */}
      <div className="flex min-h-screen min-w-0 flex-col px-3 md:ml-[244px]">
        <Navbar
          title={
            <Suspense fallback={null}>
              <NavbarTitle />
            </Suspense>
          }
          onOpenMobile={() => setMobileOpen(true)}
          userName={userName}
          userRole={userRole}
          onLogout={handleLogout}
          onOpenProfile={() => setIsProfileModalOpen(true)}
        />
        <main className="min-w-0 flex-1 py-3">{children}</main>
      </div>

      
    </div>
  );
}