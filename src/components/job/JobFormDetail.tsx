"use client";

import { ListJobFormByIdApi } from "@/src/api/job-form/api/getById";
import { Button } from "@/src/components/ui/button";
import { JobForm } from "@/src/interfaces/job-form/getAll.type";
import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, ImageOff } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { ReactNode, useState } from "react";
import NoPermission from "../common/NoPermission";
import ErrorHandling from "../Error/ErrorHandling";

const formatAmount = (n?: number) =>
  (n ?? 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// 18 Nov 2026
const formatDate = (d?: string) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

// 18 Nov 2026, 10:00 AM
const formatDateTime = (d?: string) => {
  if (!d) return "-";
  const time = new Date(d)
    .toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    .toUpperCase();
  return `${formatDate(d)}, ${time}`;
};

const fileName = (url: string) => {
  try {
    return decodeURIComponent(url.split("?")[0].split("/").pop() || url);
  } catch {
    return url;
  }
};

function Row({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-3 border-b border-[#BDBDBD] py-[10px] sm:grid-cols-[130px_minmax(0,1fr)]">
      <dt className="pt-[2px] text-[10px] font-semibold uppercase leading-[1.3] tracking-wide text-[#848484]">
        {label}
      </dt>
      <dd className="min-w-0 break-words text-[12px] leading-[1.4] text-black sm:text-[13px]">
        {children || "-"}
      </dd>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-[13px] font-semibold uppercase tracking-wide text-black sm:text-[14px]">
      {children}
    </h2>
  );
}

function HardCopyPanel({ urls }: { urls: string[] }) {
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  const current = urls[Math.min(active, urls.length - 1)];
  const markFailed = (u: string) => setFailed((p) => ({ ...p, [u]: true }));

  if (urls.length === 0) {
    return (
      <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-[10px] border border-[#A8A8A8] bg-white text-[#848484]">
        <ImageOff className="size-6" />
        <p className="text-[12px]">No hard copy uploaded</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-[#A8A8A8] bg-white p-3 sm:p-4">
      <a
        href={current}
        target="_blank"
        rel="noopener noreferrer"
        className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[8px] bg-[#F5F5F5]"
      >
        {failed[current] ? (
          <div className="flex flex-col items-center gap-2 text-[#848484]">
            <ImageOff className="size-6" />
            <span className="text-[12px]">Image could not be loaded</span>
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current}
            alt={`Hard copy ${active + 1}`}
            className="size-full object-contain"
            onError={() => markFailed(current)}
          />
        )}
      </a>

      {urls.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {urls.map((u, i) => (
            <button
              key={`${u}-${i}`}
              type="button"
              aria-label={`Show image ${i + 1}`}
              onClick={() => setActive(i)}
              className={`size-14 shrink-0 overflow-hidden rounded-[6px] border bg-[#F5F5F5] sm:size-16 ${
                i === active ? "border-2 border-black" : "border-[#ACACAC]"
              }`}
            >
              {failed[u] ? (
                <ImageOff className="m-auto size-4 text-[#848484]" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={u}
                  alt=""
                  className="size-full object-cover"
                  onError={() => markFailed(u)}
                />
              )}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <p
          className="min-w-0 truncate text-[11px] text-[#848484]"
          title={fileName(current)}
        >
          {fileName(current)}
        </p>
        <a
          href={current}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#585858] underline-offset-2 hover:underline"
        >
          <ExternalLink className="size-[13px]" />
          Open
        </a>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF]"
      aria-busy="true"
    >
      <div className="h-[52px] animate-pulse bg-[#D9D9D9] sm:h-[60px]" />
      <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-2 lg:gap-8">
        <div className="flex flex-col gap-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-5 w-full animate-pulse rounded bg-[#D9D9D9]" />
          ))}
        </div>
        <div className="aspect-[4/3] w-full animate-pulse rounded-[10px] bg-[#D9D9D9]" />
      </div>
    </div>
  );
}

export default function JobFormDetail() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { canRead, isLoaded } = usePermissions(MODULES.JOB_ENTRY_FORM);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["jobformById", id],
    queryFn: () => ListJobFormByIdApi(String(id)),
    enabled: !!id && isLoaded && canRead,
  });

  const job = ((data as any)?.data ?? data) as JobForm | undefined;

  if (isLoaded && !canRead) {
    return (
      <NoPermission message="You do not have permission to view job details." />
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center">
        <ErrorHandling message={(error as Error)?.message} />
      </div>
    );
  }

  const customerName = job?.customerNameSnapshot || job?.customerId?.name;
  const locationName = job?.locationNameSnapshot || job?.locationId?.name;
  const jobNames = job?.jobNamesSnapshot?.length
    ? job.jobNamesSnapshot
    : (job?.jobNameIds ?? []).map((x) => x.name);

  return (
    <div className="flex flex-col gap-3 font-poppins lg:px-2">
      <div>
        <Button
          type="button"
          variant="cancel"
          className="w-full sm:w-auto"
          onClick={() => router.back()}
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>
      </div>

      {!isLoaded || isLoading || !job ? (
        !isLoaded || isLoading ? (
          <DetailSkeleton />
        ) : (
          <div className="rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center text-[12px] text-[#848484]">
            Job not found
          </div>
        )
      ) : (
        <article className="overflow-hidden rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF]">
          {/* Header bar */}
          <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 bg-primary px-4 py-3 sm:px-6 sm:py-4">
            <h1 className="min-w-0 truncate text-[13px] font-semibold uppercase tracking-wide text-white sm:text-[16px]">
              Job Record <span className="mx-1 text-white/60">/</span>{" "}
              {job.jobCode}
            </h1>
            {/* <span className="inline-flex shrink-0 items-center rounded-full border border-[#0EA300] bg-[#E6F7E1] px-3 py-[3px] text-[10px] font-semibold uppercase tracking-wide text-[#0EA300] sm:text-[11px]">
              Read only
            </span> */}
          </header>

          {/* Body */}
          <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-2 lg:gap-8">
            {/* Left: form details */}
            <section className="flex min-w-0 flex-col gap-2">
              <SectionTitle>Form Details</SectionTitle>
              <dl className="flex flex-col">
                <Row label="Date">{formatDate(job.date)}</Row>
                <Row label="Job Code">{job.jobCode}</Row>
                <Row label="Job Name">
                  {jobNames.length > 0 && (
                    <span className="flex flex-wrap gap-[6px]">
                      {jobNames.map((n, i) => (
                        <span
                          key={`${n}-${i}`}
                          className="inline-flex max-w-full items-center rounded-full border border-[#ACACAC] bg-[#BFBFBF40] px-2 py-[3px] text-[11px] leading-none text-[#585858]"
                        >
                          <span className="truncate">{n}</span>
                        </span>
                      ))}
                    </span>
                  )}
                </Row>
                <Row label="LPO No.">{job.lpoNumber}</Row>
                <Row label="Customer Name">
                  {customerName && (
                    <span className="flex flex-col">
                      <span>{customerName}</span>
                      {job.customerId?.phone && (
                        <span className="text-[11px] text-[#848484]">
                          {job.customerId.phone}
                        </span>
                      )}
                    </span>
                  )}
                </Row>
                <Row label="Book Serial No.">{job.bookSerialNo}</Row>
                <Row label="Amount">
                  <span className="font-semibold">
                    {formatAmount(job.amount)}
                  </span>
                </Row>
                <Row label="Win Number">{job.winNumber}</Row>
                <Row label="Location">{locationName}</Row>
                {job.remark && <Row label="Remark">{job.remark}</Row>}
                {job.createdBy?.name && (
                  <Row label="Created By">{job.createdBy.name}</Row>
                )}
              </dl>
            </section>

            {/* Right: hard copy */}
            <section className="flex min-w-0 flex-col gap-3">
              <SectionTitle>Uploaded Hard Copy</SectionTitle>
              <HardCopyPanel urls={job.hardCopyImageUrls ?? []} />
            </section>
          </div>

          {/* Footer */}
          <footer className="border-t border-[#BDBDBD] px-4 py-3 text-[11px] text-[#848484] sm:px-6">
            Submitted: {formatDateTime(job.submittedAt || job.createdAt)}
            <span className="mx-2 hidden sm:inline">|</span>
            <span className="block sm:inline">Locked after 24 hours</span>
          </footer>
        </article>
      )}
    </div>
  );
}