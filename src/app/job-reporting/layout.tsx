"use client";

import MobileSidebar from "@/src/components/layout/MobileSidebar";
import Navbar from "@/src/components/layout/Navbar";
import { ALL_ITEMS, isActive } from "@/src/components/layout/NavConfig";
import Sidebar from "@/src/components/layout/Sidebar";
import { useAuthSession } from "@/src/hooks/usePermissions";
import { clearAuthSession } from "@/src/utility/persistAuthSession";
import { useQueryClient } from "@tanstack/react-query";
import { Loader } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import React, { Suspense, useEffect, useState } from "react";

function SidebarWithPath({
  tabletOpen,
  onClose,
}: {
  tabletOpen: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname() ?? "";
  return <Sidebar pathname={pathname} tabletOpen={tabletOpen} onClose={onClose} />;
}

function MobileSidebarWithPath() {
  const pathname = usePathname() ?? "";
  return <MobileSidebar pathname={pathname} />;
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

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [tabletSidebarOpen, setTabletSidebarOpen] = useState(false);

  const userName = session.isLoaded && session.username ? session.username : "User";
  const userRole =
    session.isLoaded && session.roles.length > 0 ? session.roles[0] : "User";

  const handleLogout = () => {
    clearAuthSession();
    queryClient.clear();
    setIsProfileModalOpen(false);
    router.replace("/login");
  };

  useEffect(() => {
    if (session.isLoaded && !session.isAuthenticated) {
      router.replace("/login");
    }
  }, [session.isLoaded, session.isAuthenticated, router]);

  if (session.isLoaded && !session.isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8FA]">
        <Loader size={28} className="animate-spin text-primary" />
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-[#F6F8FA] ">
      {/* Sidebar (drawer on md-lg tablet, fixed on lg+ desktop, hidden below md) */}
      <Suspense fallback={<Sidebar pathname="" />}>
        <SidebarWithPath
          tabletOpen={tabletSidebarOpen}
          onClose={() => setTabletSidebarOpen(false)}
        />
      </Suspense>

      {/* Content area: offset by the sidebar width on lg+ */}
      <div className="flex min-h-screen min-w-0 flex-col px-3 lg:ml-[244px] print:ml-0 print:px-0">
        <Navbar
          title={
            <Suspense fallback={null}>
              <NavbarTitle />
            </Suspense>
          }
          userName={userName}
          userRole={userRole}
          onLogout={handleLogout}
          onOpenProfile={() => setIsProfileModalOpen(true)}
          sidebarOpen={tabletSidebarOpen}
          onToggleSidebar={() => setTabletSidebarOpen((prev) => !prev)}
        />
        <main className="min-w-0 flex-1 py-3 pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-3 print:p-0">
          {children}
        </main>
      </div>

      {/* Mobile bottom footer navigation (hidden from md up) */}
      <Suspense fallback={null}>
        <MobileSidebarWithPath />
      </Suspense>
    </div>
  );
}