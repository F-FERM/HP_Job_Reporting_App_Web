"use client";

import { RefreshCw, Wifi, WifiOff } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import Logo from "@/src/components/layout/Logo";
import { Button } from "@/src/components/ui/button";
import { useNetworkStatus } from "@/src/hooks/useNetworkStatus";

export default function OfflinePage() {
  const { isOnline } = useNetworkStatus();

  useEffect(() => {
    if (isOnline) {
      // Automatically offer smooth recovery when the browser comes back online
      const timer = setTimeout(() => {
        window.location.reload();
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [isOnline]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#F6F8FA] px-4 py-8 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <div className="mb-6 flex justify-center">
          <Logo height={44} />
        </div>

        <div
          className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${
            isOnline
              ? "bg-emerald-50 text-emerald-600"
              : "bg-amber-50 text-amber-600"
          }`}
        >
          {isOnline ? (
            <Wifi className="h-7 w-7" aria-hidden="true" />
          ) : (
            <WifiOff className="h-7 w-7" aria-hidden="true" />
          )}
        </div>

        <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl">
          {isOnline ? "Connection Restored" : "You Are Offline"}
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-gray-600">
          {isOnline
            ? "Your internet connection is back. Reloading the application..."
            : "This page cannot be loaded without an active internet connection. Please check your network and try again."}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button
            type="button"
            onClick={() => window.location.reload()}
            className="h-10 gap-2 rounded-lg px-5"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try Again
          </Button>

          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-gray-200 bg-white px-5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            Go to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
