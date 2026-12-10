"use client";

import NoPermission from "@/src/components/common/NoPermission";
import { getDefaultAuthorizedRoute } from "@/src/components/layout/NavConfig";
import { useAuthSession } from "@/src/hooks/usePermissions";
import { Loader } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function JobReporting() {
  const router = useRouter();
  const session = useAuthSession();
  const defaultRoute = session.isLoaded
    ? getDefaultAuthorizedRoute(session)
    : null;

  useEffect(() => {
    if (!session.isLoaded) return;
    if (!session.isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (defaultRoute) {
      router.replace(defaultRoute);
    }
  }, [session.isLoaded, session.isAuthenticated, defaultRoute, router]);

  if (session.isLoaded && session.isAuthenticated && !defaultRoute) {
    return (
      <NoPermission
        title="No Modules Assigned"
        message="Your account does not currently have access to any modules. Please contact an administrator."
        showBack={false}
      />
    );
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader size={28} className="animate-spin text-primary" />
    </div>
  );
}