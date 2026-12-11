"use client";

import { ListCustomerApi } from "@/src/api/customer/api/getAll";
import { ExportJobsCsvApi } from "@/src/api/job-form/api/exportCsv";
import { ListJobFormApi } from "@/src/api/job-form/api/getAll";
import { ListLocationApi } from "@/src/api/location/api/getAll";
import { ListUserApi } from "@/src/api/users/api/getAll";
import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import { JobForm } from "@/src/interfaces/job-form/getAll.type";
import { formatAmount, grandTotalOf, jobCodesOf } from "@/src/utility/JobForm";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  Download,
  ExternalLink,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import reportIcon from "../../../public/icons/Reports & Search.png";
import NoPermission from "../common/NoPermission";
import PageHeader from "../common/PageHeader";
import { PaginationComponent } from "../common/PaginationComponent";
import ErrorHandling from "../Error/ErrorHandling";
import { FilterSelect } from "../form/FilterSelect";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Skeleton } from "../ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";

const OPTIONS_LIMIT = 100;

function useDebounce<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const formatReportDate = (d?: string) => {
  if (!d) return "-";
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const uniqueLposOf = (job: JobForm) =>
  Array.from(
    new Set((job.items ?? []).map((it) => it.lpoNumber?.trim()).filter(Boolean)),
  );

const triggerBlobDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// ── Shared styles ──────────────────────────────────────────────────────
const labelCls = "text-[12px] font-medium text-[#585858]";
// text-base on mobile prevents iOS Safari auto-zoom on focus
const inputCls =
  "h-9 w-full min-w-0 rounded-lg border-[#D5D5D5] bg-white text-base text-black placeholder:text-[#848484] focus-visible:border-primary sm:text-[13px]";
const dateInputCls = `${inputCls} block appearance-none [&::-webkit-date-and-time-value]:text-left`;

// Table cells: tighter on phones, roomier from sm up
const cellPad = "px-3 py-2.5 sm:px-4 sm:py-3";
const thCls = `bg-[#EAEFF5] ${cellPad} text-[11px] font-semibold whitespace-nowrap text-[#1E293B] sm:text-[12px]`;
// First column stays pinned while the table scrolls sideways on small screens
const stickyCol =
  "sticky left-0 z-10 shadow-[inset_-1px_0_0_#E2E8F0] lg:static lg:shadow-none";

export default function ReportsPage() {
  const router = useRouter();
  const { canRead, isLoaded, hasAccess } = usePermissions(MODULES.REPORT);
  const { canRead: canReadJobEntry } = usePermissions(MODULES.JOB_ENTRY_FORM);

  // Filters
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [userId, setUserId] = useState("");
  const [lpoInput, setLpoInput] = useState("");
  const [jobCodeInput, setJobCodeInput] = useState("");

  // Mobile: filter panel collapsed by default
  const [filtersOpen, setFiltersOpen] = useState(false);

  const debLpo = useDebounce(lpoInput.trim());
  const debJobCode = useDebounce(jobCodeInput.trim());

  // Dropdown searches
  const [customerSearch, setCustomerSearch] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const debCustomerSearch = useDebounce(customerSearch.trim());
  const debLocationSearch = useDebounce(locationSearch.trim());
  const debUserSearch = useDebounce(userSearch.trim());

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const activeFilterCount = [
    dateFrom,
    dateTo,
    customerId,
    locationId,
    userId,
    lpoInput.trim(),
    jobCodeInput.trim(),
  ].filter(Boolean).length;
  const hasActiveFilters = activeFilterCount > 0;

  const resetFilters = () => {
    setDateFrom("");
    setDateTo("");
    setCustomerId("");
    setLocationId("");
    setUserId("");
    setLpoInput("");
    setJobCodeInput("");
    setCurrentPage(1);
  };

  // Dropdown queries
  const { data: customersRes } = useQuery({
    queryKey: ["reportCustomerOptions", debCustomerSearch],
    queryFn: () =>
      ListCustomerApi({ page: 1, limit: OPTIONS_LIMIT, search: debCustomerSearch }),
    enabled: isLoaded && canRead,
    placeholderData: keepPreviousData,
    retry: false,
  });

  const { data: locationsRes } = useQuery({
    queryKey: ["reportLocationOptions", debLocationSearch],
    queryFn: () =>
      ListLocationApi({ page: 1, limit: OPTIONS_LIMIT, search: debLocationSearch }),
    enabled: isLoaded && canRead,
    placeholderData: keepPreviousData,
    retry: false,
  });

  const { data: usersRes } = useQuery({
    queryKey: ["reportUserOptions", debUserSearch],
    queryFn: () =>
      ListUserApi({ page: 1, limit: OPTIONS_LIMIT, search: debUserSearch }),
    enabled: isLoaded && canRead,
    placeholderData: keepPreviousData,
    retry: false,
  });

  const customerOptions = useMemo(
    () => (customersRes?.data ?? []).map((c) => ({ label: c.name, value: c._id })),
    [customersRes],
  );

  const locationOptions = useMemo(
    () => (locationsRes?.data ?? []).map((l) => ({ label: l.name, value: l._id })),
    [locationsRes],
  );

  const userOptions = useMemo(
    () =>
      (usersRes?.data ?? []).map((u) => ({
        label: u.name || u.username,
        value: u._id,
      })),
    [usersRes],
  );

  // Jobs report query
  const activeFilterParams = useMemo(
    () => ({
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      customerId: customerId || undefined,
      locationId: locationId || undefined,
      userId: userId || undefined,
      lpoNumber: debLpo || undefined,
      jobCode: debJobCode || undefined,
    }),
    [dateFrom, dateTo, customerId, locationId, userId, debLpo, debJobCode],
  );

  const { data, isLoading, isPlaceholderData, isError, error } = useQuery({
    queryKey: ["reportsJobList", currentPage, pageSize, activeFilterParams],
    queryFn: () =>
      ListJobFormApi({ page: currentPage, limit: pageSize, ...activeFilterParams }),
    placeholderData: keepPreviousData,
    enabled: isLoaded && canRead,
  });

  const totalCount = data?.pagination?.totalCount ?? 0;
  const totalJobs = data?.totals?.count ?? totalCount;
  const totalAmount = data?.totals?.amount ?? 0;

  const rows = useMemo(
    () =>
      (data?.data ?? []).map((job) => ({
        id: job._id,
        date: formatReportDate(job.date),
        codeText: jobCodesOf(job).join(", ") || "-",
        lpoText: uniqueLposOf(job).join(", ") || "-",
        customerName: job.customerNameSnapshot || job.customerId?.name || "-",
        userName: job.createdBy?.name || job.createdBy?.username || "-",
        locationName: job.locationNameSnapshot || job.locationId?.name || "-",
        amount: formatAmount(grandTotalOf(job)),
      })),
    [data],
  );

  const openJob = (id: string) => router.push(`/job-reporting/job-entry/${id}`);

  // CSV Export
  const { mutate: exportCsv, isPending: isExporting } = useMutation({
    mutationFn: () => ExportJobsCsvApi(activeFilterParams),
    onSuccess: ({ blob, filename }) => {
      triggerBlobDownload(blob, filename);
      toast.success("CSV exported successfully");
    },
    onError: (err: Error) => {
      toast.error(err?.message || "Failed to export CSV");
    },
  });

  if (isLoaded && !hasAccess) {
    return <NoPermission />;
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center">
        <ErrorHandling message={(error as Error)?.message} />
      </div>
    );
  }

  const emptyText = hasActiveFilters
    ? "No jobs match the selected filters."
    : "No jobs found.";

  return (
    <div className="flex min-w-0 flex-col gap-3 font-poppins lg:px-2">
      <PageHeader
        title="Reports & Search"
        subtitle="Filter jobs by date range, customer, location, user, LPO or job code and export to CSV."
        icon={reportIcon}
        actions={
          hasActiveFilters
            ? [
                {
                  label: "Reset Filters",
                  variant: "outline",
                  icon: <RotateCcw className="size-3.5" />,
                  onClick: resetFilters,
                },
              ]
            : undefined
        }
      />

      {!isLoaded ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-10 w-full rounded-[10px] sm:h-[156px]" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Skeleton className="h-[88px] w-full rounded-[10px]" />
            <Skeleton className="h-[88px] w-full rounded-[10px]" />
            <Skeleton className="col-span-2 h-[88px] w-full rounded-[10px] lg:col-span-1" />
          </div>
          <Skeleton className="h-[320px] w-full rounded-[10px]" />
        </div>
      ) : !canRead ? (
        <div className="rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center text-[13px] text-[#848484]">
          You do not have permission to view reports.
        </div>
      ) : (
        <>
          {/* Mobile filter toggle */}
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
            aria-controls="report-filters"
            className="flex h-11 items-center justify-between rounded-[10px] bg-[#EFEFEF] px-4 text-[13px] font-medium text-black sm:hidden"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="size-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold leading-none text-white">
                  {activeFilterCount}
                </span>
              )}
            </span>
            <ChevronDown
              className={`size-4 transition-transform ${filtersOpen ? "rotate-180" : ""}`}
            />
          </button>

          {/* Filters */}
          <section
            id="report-filters"
            className={`${
              filtersOpen ? "flex" : "hidden"
            } flex-col gap-3 rounded-[10px] bg-[#EFEFEF] p-3 sm:flex sm:p-5`}
          >
            {/* Row 1: From Date, To Date, Customer, Location */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="report-date-from" className={labelCls}>
                  From Date
                </Label>
                <Input
                  id="report-date-from"
                  type="date"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setCurrentPage(1);
                  }}
                  className={dateInputCls}
                />
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="report-date-to" className={labelCls}>
                  To Date
                </Label>
                <Input
                  id="report-date-to"
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setCurrentPage(1);
                  }}
                  className={dateInputCls}
                />
              </div>

              <div className="col-span-2 flex min-w-0 flex-col gap-1.5 sm:col-span-1">
                <Label htmlFor="report-customer" className={labelCls}>
                  Customer
                </Label>
                <FilterSelect
                  id="report-customer"
                  compact
                  placeholder="All customers"
                  options={customerOptions}
                  value={customerId}
                  onChange={(val) => {
                    setCustomerId(val);
                    setCurrentPage(1);
                  }}
                  setSearch={setCustomerSearch}
                />
              </div>

              <div className="col-span-2 flex min-w-0 flex-col gap-1.5 sm:col-span-1">
                <Label htmlFor="report-location" className={labelCls}>
                  Location
                </Label>
                <FilterSelect
                  id="report-location"
                  compact
                  placeholder="All locations"
                  options={locationOptions}
                  value={locationId}
                  onChange={(val) => {
                    setLocationId(val);
                    setCurrentPage(1);
                  }}
                  setSearch={setLocationSearch}
                />
              </div>
            </div>

            {/* Row 2: Submitted By, LPO No., Job Code */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="report-user" className={labelCls}>
                  Submitted By
                </Label>
                <FilterSelect
                  id="report-user"
                  compact
                  placeholder="All users"
                  options={userOptions}
                  value={userId}
                  onChange={(val) => {
                    setUserId(val);
                    setCurrentPage(1);
                  }}
                  setSearch={setUserSearch}
                />
              </div>

              <SearchField
                id="report-lpo"
                label="LPO No."
                placeholder="Search LPO..."
                value={lpoInput}
                onChange={(v) => {
                  setLpoInput(v);
                  setCurrentPage(1);
                }}
                clearLabel="Clear LPO filter"
              />

              <SearchField
                id="report-job-code"
                label="Job Code"
                placeholder="Search code..."
                value={jobCodeInput}
                onChange={(v) => {
                  setJobCodeInput(v);
                  setCurrentPage(1);
                }}
                clearLabel="Clear Job Code filter"
                className="sm:col-span-2 lg:col-span-1"
              />
            </div>

            {/* Mobile-only reset inside the panel */}
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                className="h-9 w-full bg-white text-[13px] sm:hidden"
              >
                <RotateCcw className="size-3.5" />
                Reset Filters
              </Button>
            )}
          </section>

          {/* Summary & Export cards */}
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <div className="flex min-w-0 flex-col justify-center gap-1 rounded-[10px] border border-[#D4E0FF] bg-[#EDF2FF] px-4 py-3 sm:px-5 sm:py-4">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#585858]">
                Total Jobs
              </span>
              {isLoading ? (
                <Skeleton className="h-7 w-16 bg-[#D4E0FF] sm:h-8 sm:w-20" />
              ) : (
                <p className="truncate text-[20px] font-bold leading-tight tabular-nums text-primary sm:text-[24px] xl:text-[28px]">
                  {totalJobs.toLocaleString("en-IN")}
                </p>
              )}
            </div>

            <div className="flex min-w-0 flex-col justify-center gap-1 rounded-[10px] border border-[#BDEEE0] bg-[#E6F7F2] px-4 py-3 sm:px-5 sm:py-4">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#585858]">
                Total Amount
              </span>
              {isLoading ? (
                <Skeleton className="h-7 w-28 bg-[#BDEEE0] sm:h-8 sm:w-40" />
              ) : (
                <p
                  className="truncate text-[20px] font-bold leading-tight tabular-nums text-[#0D9488] sm:text-[24px] xl:text-[28px]"
                  title={`AED ${formatAmount(totalAmount)}`}
                >
                  <span className="mr-1 text-[13px] font-semibold sm:text-[16px]">
                    AED
                  </span>
                  {formatAmount(totalAmount)}
                </p>
              )}
            </div>

            <div className="col-span-2 flex items-center justify-between gap-3 rounded-[10px] border border-[#D5DCEB] bg-[#F1F4FA] px-4 py-3 sm:px-5 sm:py-4 lg:col-span-1">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#585858]">
                  Export
                </span>
                <p className="truncate text-[14px] font-semibold text-black sm:text-[15px]">
                  CSV Report
                </p>
              </div>
              <Button
                type="button"
                variant="create"
                disabled={isExporting || isLoading}
                onClick={() => exportCsv()}
                className="min-w-0 shrink-0 px-4"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span className="hidden min-[380px]:inline">Exporting...</span>
                  </>
                ) : (
                  <>
                    <Download className="size-4" />
                    Export CSV
                  </>
                )}
              </Button>
            </div>
          </section>

          {/* Table — shown on every screen size, scrolls sideways when narrow */}
          <section
            className={`min-w-0 overflow-hidden rounded-[10px] border border-[#D5D5D5] bg-white transition-opacity ${
              isPlaceholderData ? "opacity-60" : ""
            }`}
          >
            <p className="border-b border-[#EFEFEF] px-3 py-2 text-[11px] text-[#848484] lg:hidden">
              Swipe the table sideways to see all columns.
            </p>

            <div className="w-full overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
              <Table className="min-w-[760px] lg:min-w-0">
                <TableHeader>
                  <TableRow className="border-b border-[#D5D5D5] bg-[#EAEFF5] hover:bg-[#EAEFF5]">
                    <TableHead className={`${thCls} ${stickyCol}`}>Date</TableHead>
                    <TableHead className={thCls}>Job Code</TableHead>
                    <TableHead className={thCls}>LPO</TableHead>
                    <TableHead className={thCls}>Customer</TableHead>
                    <TableHead className={thCls}>User</TableHead>
                    <TableHead className={thCls}>Location</TableHead>
                    <TableHead className={`${thCls} text-right`}>
                      Amount (AED)
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 6 }).map((_, idx) => (
                      <TableRow key={idx} className="border-b border-[#EFEFEF]">
                        {Array.from({ length: 7 }).map((__, colIdx) => (
                          <TableCell
                            key={colIdx}
                            className={`${cellPad} ${
                              colIdx === 0 ? `${stickyCol} bg-white` : ""
                            }`}
                          >
                            <Skeleton className="h-4 w-full max-w-[110px]" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : rows.length === 0 ? (
                    <TableEmpty colSpan={7}>{emptyText}</TableEmpty>
                  ) : (
                    rows.map((row, idx) => {
                      const stripe = idx % 2 === 1 ? "bg-[#F8FAFC]" : "bg-white";
                      return (
                        <TableRow
                          key={row.id}
                          onClick={canReadJobEntry ? () => openJob(row.id) : undefined}
                          className={`group border-b border-[#EFEFEF] text-[12px] text-[#334155] lg:text-[13px] ${stripe} ${
                            canReadJobEntry
                              ? "cursor-pointer hover:bg-[#EEF3FF] active:bg-[#E3EBFF]"
                              : "hover:bg-[#F1F5F9]"
                          }`}
                        >
                          {/* Sticky cell needs a solid background that follows hover */}
                          <TableCell
                            className={`${cellPad} ${stickyCol} ${stripe} whitespace-nowrap text-[#475569] ${
                              canReadJobEntry
                                ? "group-hover:bg-[#EEF3FF] group-active:bg-[#E3EBFF]"
                                : "group-hover:bg-[#F1F5F9]"
                            }`}
                          >
                            {row.date}
                          </TableCell>
                          <TableCell
                            className={`${cellPad} max-w-[140px] truncate font-medium text-black sm:max-w-[180px]`}
                            title={row.codeText}
                          >
                            <span className="inline-flex max-w-full items-center gap-1.5">
                              <span className="truncate">{row.codeText}</span>
                              {canReadJobEntry && (
                                <ExternalLink className="size-3 shrink-0 text-[#848484]" />
                              )}
                            </span>
                          </TableCell>
                          <TableCell
                            className={`${cellPad} max-w-[130px] truncate text-[#475569] sm:max-w-[160px]`}
                            title={row.lpoText}
                          >
                            {row.lpoText}
                          </TableCell>
                          <TableCell
                            className={`${cellPad} max-w-[160px] truncate font-medium text-black sm:max-w-[220px]`}
                            title={row.customerName}
                          >
                            {row.customerName}
                          </TableCell>
                          <TableCell
                            className={`${cellPad} max-w-[120px] truncate text-[#475569] sm:max-w-[150px]`}
                            title={row.userName}
                          >
                            {row.userName}
                          </TableCell>
                          <TableCell
                            className={`${cellPad} max-w-[130px] truncate text-[#475569] sm:max-w-[160px]`}
                            title={row.locationName}
                          >
                            {row.locationName}
                          </TableCell>
                          <TableCell
                            className={`${cellPad} whitespace-nowrap text-right font-semibold tabular-nums text-black`}
                          >
                            {row.amount}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {totalCount > 0 && (
              <div className="overflow-x-auto border-t border-[#EFEFEF]">
                <PaginationComponent
                  currentPage={currentPage}
                  totalItems={totalCount}
                  itemsPerPage={pageSize}
                  pageSizeOptions={[10, 20, 50, 100]}
                  showItemsInfo
                  onPageChange={setCurrentPage}
                  onItemsPerPageChange={(size) => {
                    setPageSize(size);
                    setCurrentPage(1);
                  }}
                />
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

/* ───────────────────────── Small helper ───────────────────────── */

function SearchField({
  id,
  label,
  placeholder,
  value,
  onChange,
  clearLabel,
  className = "",
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  clearLabel: string;
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <Label htmlFor={id} className={labelCls}>
        {label}
      </Label>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 size-4 text-[#848484]" />
        <Input
          id={id}
          type="text"
          inputMode="search"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} pl-9 pr-9`}
        />
        {value && (
          <button
            type="button"
            aria-label={clearLabel}
            onClick={() => onChange("")}
            className="absolute right-1.5 rounded-full p-1 text-[#848484] hover:bg-zinc-200 hover:text-black"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}