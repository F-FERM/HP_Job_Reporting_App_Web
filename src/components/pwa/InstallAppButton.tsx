"use client";

import { Download, PlusSquare, Share, Smartphone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { cn } from "@/src/lib/utils";
import { usePwa } from "./PwaProvider";

interface InstallAppButtonProps {
  variant?: "navbar" | "default";
  className?: string;
}

export function InstallAppButton({
  variant = "default",
  className,
}: InstallAppButtonProps) {
  const { canInstall, isInstalled, isInstalling, isIOS, promptInstall } =
    usePwa();
  const [iosModalOpen, setIosModalOpen] = useState(false);

  // Only show when installation is supported and the app is not yet installed
  if (!canInstall || isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    const result = await promptInstall();
    if (result === "ios-instructions") {
      setIosModalOpen(true);
      return;
    }

    if (result === "accepted") {
      toast.success("App installation started");
    }
  };

  return (
    <>
      <Button
        type="button"
        variant={variant === "navbar" ? "outline" : "default"}
        onClick={handleInstallClick}
        disabled={isInstalling}
        aria-label="Install App"
        title="Install HP Job Reporting App"
        className={cn(
          variant === "navbar"
            ? "h-9 w-9 rounded-lg border-primary/25 bg-primary/5 px-0 text-primary hover:bg-primary hover:text-white sm:w-auto sm:gap-1.5 sm:px-3 sm:text-xs sm:font-medium sm:normal-case"
            : "h-9 gap-2 rounded-lg px-3.5 text-sm font-medium",
          className
        )}
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className={variant === "navbar" ? "hidden sm:inline" : ""}>
          {isInstalling ? "Installing..." : "Install App"}
        </span>
      </Button>

      <Dialog open={iosModalOpen} onOpenChange={setIosModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              <Smartphone className="h-5 w-5 text-primary" aria-hidden="true" />
              Install HP Job Reporting on iOS
            </DialogTitle>
            <DialogDescription>
              {isIOS
                ? "Safari on iOS requires adding web apps manually to your Home Screen."
                : "Follow these steps to add this application to your Home Screen."}
            </DialogDescription>
          </DialogHeader>

          <ol className="space-y-3 py-2 text-sm text-gray-700">
            <li className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                1
              </span>
              <div className="flex flex-wrap items-center gap-1.5 leading-relaxed">
                <span>Tap the</span>
                <span className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 font-medium text-gray-900 shadow-xs ring-1 ring-gray-200">
                  <Share className="h-3.5 w-3.5 text-primary" />
                  Share
                </span>
                <span>button in Safari&apos;s toolbar.</span>
              </div>
            </li>

            <li className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                2
              </span>
              <div className="flex flex-wrap items-center gap-1.5 leading-relaxed">
                <span>Scroll down and select</span>
                <span className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 font-medium text-gray-900 shadow-xs ring-1 ring-gray-200">
                  <PlusSquare className="h-3.5 w-3.5 text-primary" />
                  Add to Home Screen
                </span>
                <span>.</span>
              </div>
            </li>

            <li className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                3
              </span>
              <span className="leading-relaxed">
                Tap <strong>Add</strong> in the top-right corner to launch HP
                Job Reporting from your Home Screen.
              </span>
            </li>
          </ol>

          <DialogFooter>
            <Button
              type="button"
              onClick={() => setIosModalOpen(false)}
              className="w-full sm:w-auto"
            >
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
