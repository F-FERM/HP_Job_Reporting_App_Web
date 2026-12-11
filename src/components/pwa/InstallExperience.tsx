"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Download,
  ExternalLink,
  Monitor,
  PlusSquare,
  Share,
  Smartphone,
} from "lucide-react";
import { usePwa } from "./PwaProvider";

type InstallDevice = "checking" | "android" | "ios" | "desktop";

export function InstallExperience() {
  const [device, setDevice] = useState<InstallDevice>("checking");
  const [installMessage, setInstallMessage] = useState("");
  const { canInstall, isInstalled, isInstalling, promptInstall } = usePwa();

  useEffect(() => {
    const userAgent = window.navigator.userAgent;
    const isIOS =
      /iPhone|iPad|iPod/i.test(userAgent) ||
      (window.navigator.platform === "MacIntel" &&
        window.navigator.maxTouchPoints > 1);

    if (isIOS) {
      setDevice("ios");
    } else if (/Android/i.test(userAgent)) {
      setDevice("android");
    } else {
      setDevice("desktop");
    }
  }, []);

  async function handleInstall() {
    setInstallMessage("");
    try {
      const result = await promptInstall();
      if (result === "dismissed") {
        setInstallMessage("Installation was cancelled. You can try again any time.");
      } else if (result === "unavailable") {
        setInstallMessage(
          "Use your browser menu and choose Install app or Add to Home Screen.",
        );
      }
    } catch {
      setInstallMessage("The install prompt could not be opened. Try your browser menu instead.");
    }
  }

  const isLoading = device === "checking";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:py-16">
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-8 text-center sm:mb-10">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-sky-700 text-white shadow-sm">
            <Download aria-hidden="true" size={30} />
          </div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sky-800">
            HP Job Reporting
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Install the app
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
            Add HP Job Reporting to your device for quick access. It opens from
            your home screen like an app.
          </p>
        </header>

        <section
          aria-live="polite"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
        >
          {isLoading ? (
            <p className="text-center text-sm text-slate-600">
              Checking your device…
            </p>
          ) : isInstalled ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Check aria-hidden="true" size={24} />
              </div>
              <h2 className="text-xl font-semibold">App is installed</h2>
              <p className="mt-2 text-sm text-slate-600">
                Open HP Job Reporting from your home screen, or continue in your browser.
              </p>
              <Link
                className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-sky-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                href="/"
              >
                Open HP Job Reporting <ArrowUpRight aria-hidden="true" size={18} />
              </Link>
            </div>
          ) : device === "android" ? (
            <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <div className="mb-3 flex items-center gap-3">
                  <Smartphone aria-hidden="true" className="text-sky-700" size={24} />
                  <h2 className="text-xl font-semibold">Install on Android</h2>
                </div>
                <p className="text-sm leading-6 text-slate-600">
                  Install the web app on your home screen. Your browser will show
                  its standard confirmation before adding it.
                </p>
                {!canInstall ? (
                  <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-600">
                    If the install button is unavailable, open this page in Chrome,
                    tap the menu <span className="font-semibold">⋮</span>, then choose
                    <span className="font-semibold"> Install app</span> or
                    <span className="font-semibold"> Add to Home screen</span>.
                  </p>
                ) : null}
              </div>
              {canInstall ? (
                <button
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-sky-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-wait disabled:opacity-60"
                  disabled={isInstalling}
                  onClick={handleInstall}
                  type="button"
                >
                  <Download aria-hidden="true" size={18} />
                  {isInstalling ? "Opening prompt…" : "Install app"}
                </button>
              ) : null}
            </div>
          ) : device === "ios" ? (
            <div>
              <div className="mb-3 flex items-center gap-3">
                <Smartphone aria-hidden="true" className="text-sky-700" size={24} />
                <h2 className="text-xl font-semibold">Add to iPhone or iPad</h2>
              </div>
              <p className="mb-5 text-sm leading-6 text-slate-600">
                Open this link in Safari. iOS installs this web app from Safari’s
                Share menu; an App Store app is not required.
              </p>
              <ol className="space-y-3">
                <li className="flex gap-3 rounded-lg bg-slate-50 p-3 text-sm leading-6">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-100 font-semibold text-sky-800">1</span>
                  <span>Tap the <Share aria-label="Share" className="mx-1 inline-block align-text-bottom text-sky-700" size={17} /> Share button in Safari.</span>
                </li>
                <li className="flex gap-3 rounded-lg bg-slate-50 p-3 text-sm leading-6">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-100 font-semibold text-sky-800">2</span>
                  <span>Scroll the menu and tap <strong>Add to Home Screen</strong>. If it is not visible, choose Edit Actions and add it.</span>
                </li>
                <li className="flex gap-3 rounded-lg bg-slate-50 p-3 text-sm leading-6">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-100 font-semibold text-sky-800">3</span>
                  <span>Tap <PlusSquare aria-label="Add" className="mx-1 inline-block align-text-bottom text-sky-700" size={17} /> <strong>Add</strong> to place HP Job Reporting on your home screen.</span>
                </li>
              </ol>
              <p className="mt-4 text-xs leading-5 text-slate-500">
                On browsers other than Safari, open the Share menu and choose
                “Open in Safari” first.
              </p>
            </div>
          ) : (
            <div className="text-center">
              <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-sky-100 text-sky-800">
                <Monitor aria-hidden="true" size={24} />
              </div>
              <h2 className="text-xl font-semibold">Open on this device</h2>
              <p className="mt-2 text-sm text-slate-600">
                Use HP Job Reporting in your browser, or install it from your
                browser menu if your browser offers that option.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-sky-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                  href="/"
                >
                  Open web app <ExternalLink aria-hidden="true" size={17} />
                </Link>
                {canInstall ? (
                  <button
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
                    disabled={isInstalling}
                    onClick={handleInstall}
                    type="button"
                  >
                    <Download aria-hidden="true" size={17} />
                    {isInstalling ? "Opening prompt…" : "Install app"}
                  </button>
                ) : null}
              </div>
            </div>
          )}

          {installMessage ? (
            <p className="mt-5 rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-900" role="status">
              {installMessage}
            </p>
          ) : null}
        </section>

        <p className="mt-6 text-center text-xs leading-5 text-slate-500">
          This is the secure web app at lpo.supportalfarooqgroup.com. You can
          share this same install page with Android, iPhone, iPad, and desktop users.
        </p>
      </div>
    </main>
  );
}
