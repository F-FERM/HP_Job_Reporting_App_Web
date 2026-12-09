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
      router.replace("/user-management/dashboard");
    }
  }, [router]);

  return (
    <div className="min-h-screen flex relative">
      {/* Logo — fixed top-left corner */}
      <div className="absolute top-5 left-6 z-10">
        <LoginLogo />
      </div>

      {/* Left — Login Form: full width on mobile, half on lg+ */}
      <div className="flex-1 lg:w-1/2 flex items-center justify-center bg-white px-4 sm:px-8 py-12 min-h-screen">
        <div className="flex items-center justify-center w-full h-full">
          <LoginForm />
        </div>
      </div>

      {/* Right — Illustration */}
      <div className="hidden lg:flex lg:w-1/2 items-center justify-center">
        <LoginImage />
      </div>

    
    </div>
  );
};

export default Login;