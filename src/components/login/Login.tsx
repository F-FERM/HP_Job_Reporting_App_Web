"use client";

import LoginForm from "./LoginForm";
import LoginImage from "./LoginImage";
import LoginLogo from "./LoginLogo";
import { InstallAppButton } from "@/src/components/pwa/InstallAppButton";
import { getDefaultAuthorizedRoute } from "@/src/components/layout/NavConfig";
import { useAuthSession } from "@/src/hooks/usePermissions";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

const Login = () => {
  const router = useRouter();
  const session = useAuthSession();

  useEffect(() => {
    if (session.isLoaded && session.isAuthenticated) {
      const target = getDefaultAuthorizedRoute(session) ?? "/job-reporting";
      router.replace(target);
    }
  }, [router, session]);

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      {/* Left — logo + form (full width on mobile, half on lg+) */}
      <div className="flex flex-col w-full lg:w-1/2 min-h-dvh bg-white">
        {/* Logo & Install App */}
        <header className="flex items-center justify-between gap-3 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8 sm:pt-6 lg:px-10">
          <LoginLogo />
          <InstallAppButton variant="default" />
        </header>

        {/* Form */}
        <main className="flex-1 flex items-center justify-center px-4 sm:px-8 py-8 sm:py-12">
          <LoginForm />
        </main>
      </div>

      {/* Right — Illustration (desktop only) */}
      <div className="hidden lg:flex lg:w-1/2 min-h-dvh">
        <LoginImage />
      </div>
    </div>
  );
};

export default Login;