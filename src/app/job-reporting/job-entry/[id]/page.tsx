"use client"
import JobFormDetail from "@/src/components/job/JobFormDetail";
import { Suspense } from "react";


export default function JobFormDetailPage() {
  return (
    <Suspense>

        <JobFormDetail />
    </Suspense>
);
}