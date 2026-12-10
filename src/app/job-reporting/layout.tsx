"use client";

import MobileSidebar from "@/src/components/layout/MobileSidebar";
import Navbar from "@/src/components/layout/Navbar";
import { ALL_ITEMS, isActive } from "@/src/components/layout/NavConfig";
import Sidebar from "@/src/components/layout/Sidebar";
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

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Replace with your real user data (auth hook / store)
  const userName = "Name";
  const userRole = "Owner";

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  // Replace with your real logout logic
const handleLogout = () => {
    localStorage.removeItem("access_token");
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