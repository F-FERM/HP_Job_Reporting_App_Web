"use client";

import { ExportJobExcelApi } from "@/src/api/job-form/api/exportExcel";
import { triggerBlobDownload } from "@/src/api/job-form/api/exportHelpers";
import { ListJobFormByIdApi } from "@/src/api/job-form/api/getById";
import { Button } from "@/src/components/ui/button";
import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import { JobForm } from "@/src/interfaces/job-form/getAll.type";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ExternalLink,
  FileSpreadsheet,
  ImageOff,
  Loader2,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { ReactNode, useState } from "react";
import { toast } from "sonner";
import NoPermission from "../common/NoPermission";
import ErrorHandling from "../Error/ErrorHandling";
import {
  customerDisplayOf,
  formatAmount,
  itemDisplayOf,
  savedItemFigures,
  sumFigures,
} from "../../utility/JobForm";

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

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex max-w-full items-center rounded-[12px] border border-[#ACACAC] bg-[#BFBFBF40] px-2 py-[3px] text-[11px] leading-[1.3] text-[#585858]">
      <span className="min-w-0 break-words">{children}</span>
    </span>
  );
}

function HardCopyPanel({ urls }: { urls: string[] }) {
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  const current = urls[Math.min(active, urls.length - 1)];
  const markFailed = (u: string) => setFailed((p) => ({ ...p, [u]: true }));

  if (urls.length === 0) {
    return (
      <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-[10px] border border-[#A8A8A8] bg-white text-[#848484] sm:min-h-[200px]">
        <ImageOff className="size-6" />
        <p className="text-[12px]">No hard copy uploaded</p>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-[10px] border border-[#A8A8A8] bg-white p-3 sm:p-4">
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
            className="absolute inset-0 size-full object-contain"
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
          className="inline-flex shrink-0 items-center gap-1 py-1 text-[11px] font-medium text-[#585858] underline-offset-2 hover:underline"
        >
          <ExternalLink className="size-[13px]" />
          Open
        </a>
      </div>
    </div>
  );
}

function ItemsSection({ job }: { job: JobForm }) {
  const items = job.items ?? [];
  const rows = items.map((it) => ({ it, fig: savedItemFigures(it) }));
  const sums = sumFigures(rows.map((r) => r.fig));
  const grand =
    typeof job.finalTotalAmount === "number" ? job.finalTotalAmount : sums.grand;

  if (items.length === 0) {
    return (
      <div className="rounded-[10px] border border-[#A8A8A8] bg-white px-4 py-8 text-center text-[12px] text-[#848484]">
        No items
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {/* Phones: one card per row. Tablets: two per row */}
      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:hidden">
        {rows.map(({ it, fig }, i) => (
          <li
            key={`${it.jobCardNumber ?? it.jobCode ?? "item"}-${i}`}
            className="min-w-0 rounded-[10px] border border-[#A8A8A8] bg-white p-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 flex-col items-start gap-[6px]">
                <span className="text-[10px] text-[#848484]">Item {i + 1}</span>
                <span className="max-w-full break-words text-[13px] font-semibold text-black">
                  {it.jobCardNumber || it.jobCode || "-"}
                </span>
                {itemDisplayOf(it) && <Chip>{itemDisplayOf(it)}</Chip>}
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <span className="text-[10px] uppercase text-[#848484]">Total</span>
                <span className="text-[14px] font-semibold text-black">
                  {formatAmount(fig.total)}
                </span>
              </div>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#E0E0E0] pt-2 text-[12px]">
              <div className="min-w-0">
                <dt className="text-[10px] uppercase text-[#848484]">
                  Job Card No.
                </dt>
                <dd className="break-words text-black">
                  {it.jobCardNumber || "-"}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] uppercase text-[#848484]">WIN No.</dt>
                <dd className="break-words text-black">
                  {it.winNumber || it.lpoNumber || "-"}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] uppercase text-[#848484]">Amount</dt>
                <dd className="break-words text-black">
                  {formatAmount(fig.amount)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] uppercase text-[#848484]">VAT</dt>
                <dd className="text-black">
                  {formatAmount(fig.vatAmount)}{" "}
                  <span className="text-[#848484]">({fig.vatPercentage}%)</span>
                </dd>
              </div>
              {it.remark && (
                <div className="col-span-2 min-w-0">
                  <dt className="text-[10px] uppercase text-[#848484]">Remark</dt>
                  <dd className="break-words text-[#585858]">{it.remark}</dd>
                </div>
              )}
            </dl>
          </li>
        ))}
      </ul>

      {/* Desktop: table */}
      <div className="hidden overflow-x-auto rounded-[10px] border border-[#A8A8A8] bg-white lg:block">
        <table className="w-full min-w-[760px] border-collapse text-left text-[12px] xl:text-[13px]">
          <thead className="bg-[#F5F5F5] text-[10px] uppercase tracking-wide text-[#848484]">
            <tr>
              <th className="px-3 py-2 font-semibold">#</th>
              <th className="px-3 py-2 font-semibold">Job Card No.</th>
              <th className="px-3 py-2 font-semibold">Job Name</th>
              <th className="px-3 py-2 font-semibold">WIN No.</th>
              <th className="px-3 py-2 font-semibold">Remark</th>
              <th className="px-3 py-2 text-right font-semibold">Amount</th>
              <th className="px-3 py-2 text-right font-semibold">VAT</th>
              <th className="px-3 py-2 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ it, fig }, i) => (
              <tr
                key={`${it.jobCardNumber ?? it.jobCode ?? "item"}-${i}`}
                className="border-t border-[#E0E0E0] align-top"
              >
                <td className="px-3 py-2 text-[#848484]">{i + 1}</td>
                <td className="px-3 py-2 font-medium text-black">
                  {it.jobCardNumber || it.jobCode || "-"}
                </td>
                <td className="px-3 py-2">
                  {itemDisplayOf(it) ? <Chip>{itemDisplayOf(it)}</Chip> : "-"}
                </td>
                <td className="px-3 py-2 text-black">
                  {it.winNumber || it.lpoNumber || "-"}
                </td>
                <td className="max-w-[200px] break-words px-3 py-2 text-[#585858]">
                  {it.remark || "-"}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-black">
                  {formatAmount(fig.amount)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-black">
                  {formatAmount(fig.vatAmount)}
                  <span className="ml-1 text-[#848484]">
                    ({fig.vatPercentage}%)
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-black">
                  {formatAmount(fig.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals */}
      <div className="rounded-[10px] border border-[#A8A8A8] bg-white p-3 sm:ml-auto sm:w-[320px] sm:p-4">
        <dl className="flex flex-col gap-2 text-[12px] sm:text-[13px]">
          <div className="flex items-center justify-between gap-3 text-[#585858]">
            <dt>Subtotal</dt>
            <dd>{formatAmount(sums.subtotal)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 text-[#585858]">
            <dt>VAT</dt>
            <dd>{formatAmount(sums.vat)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-[#D5D5D5] pt-2 text-black">
            <dt className="font-semibold">Grand Total</dt>
            <dd className="text-[15px] font-semibold sm:text-[16px]">
              {formatAmount(grand)}
            </dd>
          </div>
        </dl>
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
      <div className="grid grid-cols-1 gap-6 p-3 sm:p-6 lg:grid-cols-2 lg:gap-8">
        {/* Details */}
        <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-5 w-full animate-pulse rounded bg-[#D9D9D9]"
            />
          ))}
        </div>
        {/* Items */}
        <div className="flex flex-col gap-2 lg:col-span-2 lg:row-start-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-12 w-full animate-pulse rounded bg-[#D9D9D9]"
            />
          ))}
        </div>
        {/* Image: last on mobile, top right on desktop */}
        <div className="aspect-[4/3] w-full animate-pulse rounded-[10px] bg-[#D9D9D9] lg:col-start-2 lg:row-start-1" />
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

  const { mutate: exportExcel, isPending: isExporting } = useMutation({
    mutationFn: () => ExportJobExcelApi(String(id)),
    onSuccess: ({ blob, filename }) => {
      triggerBlobDownload(blob, filename);
      toast.success("Excel exported successfully");
    },
    onError: (err: Error) => {
      toast.error(err?.message || "Failed to export Excel");
    },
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

  const customerDisplay = job ? customerDisplayOf(job) : "";
  const locationName = job?.locationNameSnapshot || job?.locationId?.name;
  const cardNos = (job?.items ?? [])
    .map((it) => it.jobCardNumber || it.jobCode)
    .filter((v): v is string => Boolean(v));
  const headerCode =
    cardNos.length > 1
      ? `${cardNos[0]} +${cardNos.length - 1}`
      : cardNos[0] ?? "";

  return (
    <div className="flex w-full min-w-0 flex-col gap-3 font-poppins lg:px-2">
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
        <article className="min-w-0 overflow-hidden rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF]">
          {/* Header bar */}
          <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 bg-primary px-3 py-3 sm:px-6 sm:py-4">
            <h1 className="min-w-0 break-words text-[13px] font-semibold uppercase tracking-wide text-white sm:text-[16px]">
              Job Record
              {headerCode && (
                <>
                  <span className="mx-1 text-white/60">/</span> {headerCode}
                </>
              )}
            </h1>
            <span className="shrink-0 text-[12px] font-semibold text-white sm:text-[14px]">
              {formatAmount(
                typeof job.finalTotalAmount === "number"
                  ? job.finalTotalAmount
                  : sumFigures((job.items ?? []).map(savedItemFigures)).grand,
              )}
            </span>
          </header>

          {/* Actions bar */}
          <div className="flex justify-end border-b border-[#BDBDBD] px-3 py-2.5 sm:px-6 sm:py-3">
            <Button
              type="button"
              variant="create"
              className=" sm:w-auto"
              disabled={isExporting}
              onClick={() => exportExcel()}
            >
              {isExporting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <FileSpreadsheet className="size-4" />
                  Export CSV
                </>
              )}
            </Button>
          </div>

          {/*
            Body
            Mobile / tablet (DOM order): details, items, hard copy
            Desktop (lg+): details | hard copy, then items full width
          */}
          <div className="grid grid-cols-1 gap-6 p-3 sm:p-6 lg:grid-cols-2 lg:gap-8">
            {/* Form details */}
            <section className="flex min-w-0 flex-col gap-2 lg:col-start-1 lg:row-start-1">
              <SectionTitle>Form Details</SectionTitle>
              <dl className="flex flex-col">
                <Row label="Date">{formatDate(job.date)}</Row>
                <Row label="Location">{locationName}</Row>
                <Row label="Customer">
                  {customerDisplay && (
                    <span className="flex flex-col">
                      <span>{customerDisplay}</span>
                      {job.customerId?.phone && (
                        <span className="text-[11px] text-[#848484]">
                          {job.customerId.phone}
                        </span>
                      )}
                    </span>
                  )}
                </Row>
                <Row label="Book Serial No.">
                  {job.serialNo || job.bookSerialNo}
                </Row>
                <Row label="LPO Number">{job.lpoNumber}</Row>
                <Row label="Items">{String(job.items?.length ?? 0)}</Row>
                {job.createdBy?.name && (
                  <Row label="Created By">{job.createdBy.name}</Row>
                )}
              </dl>
            </section>

            {/* Items */}
            <section className="flex min-w-0 flex-col gap-3 lg:col-span-2 lg:row-start-2">
              <SectionTitle>Job Items</SectionTitle>
              <ItemsSection job={job} />
            </section>

            {/* Hard copy */}
            <section className="flex min-w-0 flex-col gap-3 lg:col-start-2 lg:row-start-1">
              <SectionTitle>Uploaded Hard Copy</SectionTitle>
              <HardCopyPanel urls={job.hardCopyImageUrls ?? []} />
            </section>
          </div>

          {/* Footer */}
          <footer className="border-t border-[#BDBDBD] px-3 py-3 text-[11px] text-[#848484] sm:px-6">
            Submitted: {formatDateTime(job.submittedAt || job.createdAt)}
            <span className="mx-2 hidden sm:inline">|</span>
            <span className="block sm:inline">Locked after 24 hours</span>
          </footer>
        </article>
      )}
    </div>
  );
}