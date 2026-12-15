"use client";

import { useAuthSession } from "@/src/hooks/usePermissions";
import { ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "../ui/button";

interface NoPermissionProps {
  title?: string;
  message?: string;
  showBack?: boolean;
}

export default function NoPermission({
  title = "Access Denied",
  message = "You do not have permission to access this module.",
  showBack = true,
}: NoPermissionProps) {
  const router = useRouter();
  const session = useAuthSession();

  // Do not show Access Denied while logged out or redirecting to login
  if (!session.isLoaded || !session.isAuthenticated) {
    return null;
  }

  return (
    <div className="flex min-h-[50vh] items-center justify-center p-4 font-poppins">
      <div className="flex w-full max-w-[440px] flex-col items-center gap-4 rounded-[12px] border border-[#D5D5D5] bg-[#EFEFEF] px-6 py-8 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-red-100 text-red-600">
          <ShieldAlert className="size-6" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-[16px] font-semibold text-black sm:text-[18px]">
            {title}
          </h2>
          <p className="text-[13px] leading-[1.5] text-[#6B6B6B]">{message}</p>
        </div>
        {showBack && (
          <Button
            type="button"
            variant="cancel"
            className="w-auto"
            onClick={() => router.back()}
          >
            Go Back
          </Button>
        )}
      </div>
    </div>
  );
}
