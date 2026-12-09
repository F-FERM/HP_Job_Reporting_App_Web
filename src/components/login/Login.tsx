"use client";

import LoginForm from "./LoginForm";
import LoginImage from "./LoginImage";
import LoginLogo from "./LoginLogo";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

const Login = () => {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token) {
      router.replace("/job-reporting/customer");
    }
  }, [router]);

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      {/* Left — logo + form (full width on mobile, half on lg+) */}
      <div className="flex flex-col w-full lg:w-1/2 min-h-dvh bg-white">
        {/* Logo */}
        <header className="px-4 sm:px-8 lg:px-10 pt-5 sm:pt-6">
          <LoginLogo />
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