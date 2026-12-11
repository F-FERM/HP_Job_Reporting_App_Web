import type { Metadata } from "next";
import { InstallExperience } from "@/src/components/pwa/InstallExperience";

export const metadata: Metadata = {
  title: "Install HP Job Reporting",
  description:
    "Install HP Job Reporting on Android, add it to your iPhone or iPad home screen, or open the web app.",
  alternates: {
    canonical: "/install",
  },
};

export default function InstallPage() {
  return <InstallExperience />;
}
