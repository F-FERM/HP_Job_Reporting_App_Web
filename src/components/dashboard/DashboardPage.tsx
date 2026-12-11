"use client";

import { GetJobsDashboardApi } from "@/src/api/job-form/api/dashboard";
import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import {
  DashboardAmountRange,
  DashboardDailyTrendItem,
} from "@/src/interfaces/job-form/dashboard.type";
import { formatAmount } from "@/src/utility/JobForm";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Briefcase,
  CalendarDays,
  ExternalLink,
  Layers,
  MapPin,
  Receipt,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import dashboardIcon from "../../../public/logo/logo.png";
import NoPermission from "../common/NoPermission";
import PageHeader from "../common/PageHeader";
import ErrorHandling from "../Error/ErrorHandling";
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

/* ───────────────────────── Date helpers ───────────────────────── */

const formatDateShort = (d?: string) => {
  if (!d) return "-";
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return d;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatAxisDate = (d: string) => {
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return d;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
};

const toIsoLocalDate = (d: Date) => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

/** First and last day of the current month, e.g. 2026-12-01 → 2026-12-31 */
const getCurrentMonthRange = () => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  // Day 0 of next month = last day of this month (handles 28/29/30/31)
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { start: toIsoLocalDate(first), end: toIsoLocalDate(last) };
};

interface DateRangeState {
  start: string;
  end: string;
  ready: boolean;
}

const SERVER_RANGE: DateRangeState = { start: "", end: "", ready: false };
let cachedClientRange: DateRangeState | null = null;
const subscribeNoop = () => () => {};
const getServerRange = () => SERVER_RANGE;
const getClientRange = (): DateRangeState => {
  if (!cachedClientRange) {
    const { start, end } = getCurrentMonthRange();
    cachedClientRange = { start, end, ready: true };
  }
  return cachedClientRange;
};

const labelCls = "text-[12px] font-medium text-[#585858]";
// text-base below sm stops iOS Safari from zooming on focus; min-w-0/max-w-full
// stops the native date control from pushing the grid wider than the screen.
const dateInputCls =
  "block h-10 w-full min-w-0 max-w-full appearance-none rounded-lg border-[#D5D5D5] bg-white px-3 text-base text-black focus-visible:border-primary sm:h-9 sm:text-[13px] [&::-webkit-date-and-time-value]:text-left [&::-webkit-datetime-edit]:p-0";
const thCls =
  "bg-[#EAEFF5] px-4 py-3 text-[12px] font-semibold whitespace-nowrap text-[#1E293B]";

/* ───────────────────────── Page ───────────────────────── */

export default function DashboardPage() {
  const router = useRouter();
  const {
    canRead: canReadReport,
    isLoaded,
    hasAccess: hasReportAccess,
  } = usePermissions(MODULES.REPORT);
  const { canRead: canReadJobEntry } = usePermissions(MODULES.JOB_ENTRY_FORM);

  // Default range: 1st → last day of the current month (client-only snapshot keeps prerender pure)
  const defaultRange = useSyncExternalStore(
    subscribeNoop,
    getClientRange,
    getServerRange,
  );
  const [customRange, setCustomRange] = useState<{
    start: string;
    end: string;
  } | null>(null);
  const startDate = customRange ? customRange.start : defaultRange.start;
  const endDate = customRange ? customRange.end : defaultRange.end;

  const [selectedTrendDate, setSelectedTrendDate] = useState<string | null>(
    null,
  );

  const canViewDashboard = canReadReport || canReadJobEntry;

  const { data: res, isLoading, isPlaceholderData, isError, error } = useQuery({
    queryKey: ["jobsDashboard", startDate, endDate],
    queryFn: () =>
      GetJobsDashboardApi({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
    placeholderData: keepPreviousData,
    enabled: isLoaded && canViewDashboard && defaultRange.ready,
  });

  const dashboard = res?.data;
  const summary = dashboard?.summary;
  const dailyTrend = useMemo(
    () =>
      [...(dashboard?.dailyTrend ?? [])].sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    [dashboard?.dailyTrend],
  );
  const byLocation = dashboard?.byLocation ?? [];
  const byCustomer = dashboard?.byCustomer ?? [];
  const byUser = dashboard?.byUser ?? [];
  const amountRanges = dashboard?.amountRanges ?? [];
  const recentEntries = dashboard?.recentEntries ?? [];

  const fadeCls = isPlaceholderData ? "opacity-60" : "";

  if (isLoaded && !hasReportAccess && !canReadJobEntry) {
    return <NoPermission />;
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center">
        <ErrorHandling message={(error as Error)?.message} />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col gap-3 overflow-x-hidden font-poppins lg:px-2">
      <PageHeader
        title="Dashboard"
        subtitle="Track job revenue, VAT summary, daily trends, and breakdowns across locations, customers, and users."
        icon={dashboardIcon}
      />

      {!isLoaded ? (
        <DashboardSkeleton />
      ) : !canViewDashboard ? (
        <div className="rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center text-[13px] text-[#848484]">
          You do not have permission to view the dashboard.
        </div>
      ) : (
        <>
          {/* Date filter bar
              < 400px  : stacked, full-width inputs
              400–1023 : two equal columns filling the width
              lg+      : single row, fixed 180px inputs, pushed to the right end */}
          <section className="min-w-0 rounded-[10px] bg-[#EFEFEF] p-3 sm:p-4">
            <div className="grid min-w-0 grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:flex lg:items-end lg:justify-end lg:gap-4">
              <div className="flex min-w-0 flex-col gap-1.5 lg:w-[180px]">
                <Label htmlFor="dash-start-date" className={labelCls}>
                  Start Date
                </Label>
                <Input
                  id="dash-start-date"
                  type="date"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(e) => {
                    setCustomRange({ start: e.target.value, end: endDate });
                    setSelectedTrendDate(null);
                  }}
                  className={dateInputCls}
                />
              </div>

              <div className="flex min-w-0 flex-col gap-1.5 lg:w-[180px]">
                <Label htmlFor="dash-end-date" className={labelCls}>
                  End Date
                </Label>
                <Input
                  id="dash-end-date"
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => {
                    setCustomRange({ start: startDate, end: e.target.value });
                    setSelectedTrendDate(null);
                  }}
                  className={dateInputCls}
                />
              </div>
            </div>
          </section>

          {/* KPI Summary Cards */}
          <section
            className={`grid min-w-0 grid-cols-1 gap-2.5 transition-opacity min-[360px]:grid-cols-2 sm:gap-3 lg:grid-cols-4 ${fadeCls}`}
          >
            <KpiCard
              label="Final Total Amount"
              value={`AED ${formatAmount(summary?.finalTotalAmount ?? 0)}`}
              subLabel="Net total incl. VAT"
              icon={<Wallet className="size-4 text-primary" />}
              tone="blue"
              loading={isLoading}
            />
            <KpiCard
              label="Job Entries"
              value={(summary?.jobEntryCount ?? 0).toLocaleString("en-IN")}
              subLabel="Submitted job forms"
              icon={<Briefcase className="size-4 text-[#4F46E5]" />}
              tone="indigo"
              loading={isLoading}
            />
            <KpiCard
              label="Base Amount"
              value={`AED ${formatAmount(summary?.baseAmount ?? 0)}`}
              subLabel="Before VAT"
              icon={<Layers className="size-4 text-[#0D9488]" />}
              tone="teal"
              loading={isLoading}
            />
            <KpiCard
              label="VAT Amount"
              value={`AED ${formatAmount(summary?.vatAmount ?? 0)}`}
              subLabel={`Taxable: AED ${formatAmount(summary?.taxableAmount ?? 0)}`}
              icon={<Receipt className="size-4 text-[#D97706]" />}
              tone="amber"
              loading={isLoading}
            />
          </section>

          {/* Daily Trend + Amount Ranges */}
          <section
            className={`grid min-w-0 grid-cols-1 gap-3 transition-opacity xl:grid-cols-12 ${fadeCls}`}
          >
            <div className="min-w-0 xl:col-span-7">
              <DailyTrendCard
                items={dailyTrend}
                loading={isLoading}
                selectedDate={selectedTrendDate}
                onSelectDate={setSelectedTrendDate}
              />
            </div>
            <div className="min-w-0 xl:col-span-5">
              <AmountRangesCard ranges={amountRanges} loading={isLoading} />
            </div>
          </section>

          {/* Breakdowns: Location, Customer, User */}
          <section
            className={`grid min-w-0 grid-cols-1 gap-3 transition-opacity md:grid-cols-2 xl:grid-cols-3 ${fadeCls}`}
          >
            <BreakdownCard
              title="By Location"
              icon={<MapPin className="size-4 text-primary" />}
              loading={isLoading}
              emptyText="No location data for this period."
              items={byLocation.map((loc) => ({
                id: loc._id,
                title: loc.name || "Unknown",
                count: loc.jobEntryCount,
                amount: loc.finalTotalAmount,
              }))}
            />

            <BreakdownCard
              title="By Customer"
              icon={<Users className="size-4 text-[#0D9488]" />}
              loading={isLoading}
              emptyText="No customer data for this period."
              accentClass="bg-[#0D9488]"
              items={byCustomer.map((cust) => ({
                id: cust._id,
                title: cust.name || "Unknown",
                count: cust.jobEntryCount,
                amount: cust.finalTotalAmount,
              }))}
            />

            <BreakdownCard
              title="By User"
              icon={<UserCheck className="size-4 text-[#4F46E5]" />}
              loading={isLoading}
              emptyText="No user data for this period."
              accentClass="bg-[#4F46E5]"
              className="md:col-span-2 xl:col-span-1"
              items={byUser.map((u) => ({
                id: u._id,
                title: u.name || u.username || "Unknown",
                subtitle: u.username ? `@${u.username}` : undefined,
                count: u.jobEntryCount,
                amount: u.finalTotalAmount,
              }))}
            />
          </section>

          {/* Recent Entries */}
          <section
            className={`min-w-0 overflow-hidden rounded-[10px] border border-[#D5D5D5] bg-white transition-opacity ${fadeCls}`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#EFEFEF] px-3 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-2">
                <CalendarDays className="size-4 shrink-0 text-primary" />
                <h2 className="truncate text-[14px] font-semibold text-black sm:text-[15px]">
                  Recent Entries
                </h2>
              </div>
              {canReadJobEntry && (
                <button
                  type="button"
                  onClick={() => router.push("/job-reporting/job-entry")}
                  className="shrink-0 py-1 text-[12px] font-medium text-primary hover:underline"
                >
                  View all jobs
                </button>
              )}
            </div>

            {/* Mobile + tablet card list (table only from lg, so it never needs sideways scroll on tablets) */}
            <ul className="divide-y divide-[#EFEFEF] lg:hidden">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <li key={i} className="flex flex-col gap-2 p-4">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48 max-w-full" />
                  </li>
                ))
              ) : recentEntries.length === 0 ? (
                <li className="px-4 py-10 text-center text-[13px] text-[#848484]">
                  No recent entries found.
                </li>
              ) : (
                recentEntries.map((entry) => {
                  const inner = (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="flex min-w-0 items-center gap-1.5 text-[14px] font-semibold text-black">
                            <span className="truncate">
                              {entry.bookSerialNo || "-"}
                            </span>
                            {canReadJobEntry && (
                              <ExternalLink className="size-3 shrink-0 text-[#848484]" />
                            )}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#848484]">
                            {formatDateShort(entry.date)}
                          </p>
                        </div>
                        <p className="max-w-[55%] shrink-0 truncate text-right text-[13px] font-bold tabular-nums text-black min-[400px]:text-[14px]">
                          AED {formatAmount(entry.finalTotalAmount)}
                        </p>
                      </div>
                      <div className="mt-2.5 grid grid-cols-1 gap-x-3 gap-y-1.5 text-[12px] text-[#475569] min-[400px]:grid-cols-2">
                        <p className="truncate font-medium text-black min-[400px]:col-span-2">
                          {entry.customerName || "-"}
                        </p>
                        <p className="flex min-w-0 items-center gap-1">
                          <MapPin className="size-3 shrink-0 text-[#94A3B8]" />
                          <span className="truncate">
                            {entry.locationName || "-"}
                          </span>
                        </p>
                        <p className="flex min-w-0 items-center gap-1 min-[400px]:justify-end">
                          <UserCheck className="size-3 shrink-0 text-[#94A3B8]" />
                          <span className="truncate">
                            {entry.creatorName || "-"}
                          </span>
                        </p>
                      </div>
                    </>
                  );

                  return (
                    <li key={entry._id} className="min-w-0">
                      {canReadJobEntry ? (
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/job-reporting/job-entry/${entry._id}`)
                          }
                          className="block w-full min-w-0 p-3 text-left transition-colors hover:bg-[#EDF2FF]/60 active:bg-[#EDF2FF] sm:p-4"
                        >
                          {inner}
                        </button>
                      ) : (
                        <div className="p-3 sm:p-4">{inner}</div>
                      )}
                    </li>
                  );
                })
              )}
            </ul>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <Table className="min-w-[740px]">
                <TableHeader>
                  <TableRow className="border-b border-[#D5D5D5] bg-[#EAEFF5] hover:bg-[#EAEFF5]">
                    <TableHead className={thCls}>Date</TableHead>
                    <TableHead className={thCls}>Book Serial No</TableHead>
                    <TableHead className={thCls}>Customer</TableHead>
                    <TableHead className={thCls}>Location</TableHead>
                    <TableHead className={thCls}>Created By</TableHead>
                    <TableHead className={`${thCls} text-right`}>
                      Final Total
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <TableRow key={i} className="border-b border-[#EFEFEF]">
                        {Array.from({ length: 6 }).map((__, c) => (
                          <TableCell key={c} className="px-4 py-3">
                            <Skeleton className="h-4 w-full max-w-[110px]" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : recentEntries.length === 0 ? (
                    <TableEmpty colSpan={6}>
                      No recent entries found.
                    </TableEmpty>
                  ) : (
                    recentEntries.map((entry, idx) => (
                      <TableRow
                        key={entry._id}
                        onClick={
                          canReadJobEntry
                            ? () =>
                                router.push(
                                  `/job-reporting/job-entry/${entry._id}`,
                                )
                            : undefined
                        }
                        className={`border-b border-[#EFEFEF] text-[12px] text-[#334155] lg:text-[13px] ${
                          idx % 2 === 1 ? "bg-[#F8FAFC]" : "bg-white"
                        } ${
                          canReadJobEntry
                            ? "cursor-pointer hover:bg-[#EDF2FF]/60"
                            : "hover:bg-[#F1F5F9]"
                        }`}
                      >
                        <TableCell className="whitespace-nowrap px-4 py-3 text-[#475569]">
                          {formatDateShort(entry.date)}
                        </TableCell>
                        <TableCell className="px-4 py-3 font-medium text-black">
                          <span className="inline-flex items-center gap-1.5">
                            <span>{entry.bookSerialNo || "-"}</span>
                            {canReadJobEntry && (
                              <ExternalLink className="size-3 shrink-0 text-[#848484]" />
                            )}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate px-4 py-3 font-medium text-black">
                          {entry.customerName || "-"}
                        </TableCell>
                        <TableCell className="max-w-[160px] truncate px-4 py-3 text-[#475569]">
                          {entry.locationName || "-"}
                        </TableCell>
                        <TableCell className="max-w-[160px] truncate px-4 py-3 text-[#475569]">
                          {entry.creatorName || "-"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-black">
                          AED {formatAmount(entry.finalTotalAmount)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

/* ───────────────────────── Subcomponents ───────────────────────── */

const KPI_TONES = {
  blue: {
    wrap: "border-[#D4E0FF] bg-[#EDF2FF]",
    value: "text-primary",
    badge: "bg-white/80",
  },
  indigo: {
    wrap: "border-[#C7D2FE] bg-[#EEF2FF]",
    value: "text-[#4338CA]",
    badge: "bg-white/80",
  },
  teal: {
    wrap: "border-[#BDEEE0] bg-[#E6F7F2]",
    value: "text-[#0D9488]",
    badge: "bg-white/80",
  },
  amber: {
    wrap: "border-[#FDE68A] bg-[#FEF3C7]/60",
    value: "text-[#B45309]",
    badge: "bg-white/80",
  },
};

function KpiCard({
  label,
  value,
  subLabel,
  icon,
  tone,
  loading,
}: {
  label: string;
  value: string;
  subLabel: string;
  icon: ReactNode;
  tone: keyof typeof KPI_TONES;
  loading: boolean;
}) {
  const styles = KPI_TONES[tone];
  return (
    <div
      className={`flex min-w-0 flex-col gap-1.5 rounded-[10px] border px-3 py-3 sm:gap-2 sm:px-5 sm:py-4 ${styles.wrap}`}
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <span className="truncate text-[10px] font-semibold uppercase tracking-wide text-[#585858] sm:text-[11px]">
          {label}
        </span>
        <span
          className={`flex size-6 shrink-0 items-center justify-center rounded-lg sm:size-7 ${styles.badge}`}
        >
          {icon}
        </span>
      </div>
      {loading ? (
        <Skeleton className="h-6 w-24 max-w-full sm:h-7 sm:w-28" />
      ) : (
        <p
          className={`truncate text-[15px] font-bold leading-tight tabular-nums min-[400px]:text-[17px] sm:text-[20px] lg:text-[18px] min-[1100px]:text-[20px] xl:text-[24px] ${styles.value}`}
          title={value}
        >
          {value}
        </p>
      )}
      <span className="truncate text-[10px] text-[#6B6B6B] sm:text-[11px]">
        {subLabel}
      </span>
    </div>
  );
}

function DailyTrendCard({
  items,
  loading,
  selectedDate,
  onSelectDate,
}: {
  items: DashboardDailyTrendItem[];
  loading: boolean;
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const maxAmount = Math.max(
    ...items.map((it) => it.finalTotalAmount || 0),
    1,
  );
  const activeItem =
    items.find((it) => it.date === selectedDate) ?? items[items.length - 1];

  // On narrow screens, start scrolled to the latest day
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [items]);

  return (
    <div className="flex h-full min-w-0 flex-col gap-3 rounded-[10px] border border-[#D5D5D5] bg-white p-3 sm:p-5">
      <div className="flex min-w-0 flex-col gap-2 min-[480px]:flex-row min-[480px]:items-start min-[480px]:justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="size-4 shrink-0 text-primary" />
          <h2 className="text-[14px] font-semibold text-black sm:text-[15px]">
            Daily Trend
          </h2>
        </div>
        {activeItem && !loading && (
          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-lg bg-[#F6F8FA] px-2.5 py-1 text-[11px] text-[#475569] min-[480px]:justify-end min-[480px]:text-right">
            <span className="font-semibold text-black">
              {formatDateShort(activeItem.date)}
            </span>
            <span>
              {activeItem.jobEntryCount}{" "}
              {activeItem.jobEntryCount === 1 ? "job" : "jobs"}
            </span>
            <span className="font-semibold text-primary">
              AED {formatAmount(activeItem.finalTotalAmount)}
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <Skeleton className="h-[180px] w-full rounded-lg sm:h-[200px]" />
      ) : items.length === 0 ? (
        <div className="flex h-[180px] items-center justify-center rounded-lg bg-[#F8FAFC] px-4 text-center text-[13px] text-[#848484] sm:h-[200px]">
          No trend data for the selected date range.
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="mt-auto -mx-3 overflow-x-auto px-3 pt-2 [-webkit-overflow-scrolling:touch] sm:mx-0 sm:px-0"
        >
          <div className="flex h-[180px] min-w-full items-end gap-1.5 border-b border-[#E5E7EB] px-1 pb-2 sm:h-[196px] sm:gap-2">
            {items.map((item) => {
              const pct = Math.max(
                Math.round((item.finalTotalAmount / maxAmount) * 100),
                6,
              );
              const isSelected = activeItem?.date === item.date;

              return (
                <button
                  key={item.date}
                  type="button"
                  onMouseEnter={() => onSelectDate(item.date)}
                  onClick={() => onSelectDate(item.date)}
                  aria-label={`${formatDateShort(item.date)}: AED ${formatAmount(item.finalTotalAmount)}, ${item.jobEntryCount} jobs`}
                  title={`${formatDateShort(item.date)}: AED ${formatAmount(item.finalTotalAmount)} (${item.jobEntryCount} jobs)`}
                  className="group flex h-full w-[34px] shrink-0 flex-col items-center justify-end gap-1.5 focus:outline-none sm:w-auto sm:min-w-[36px] sm:flex-1"
                >
                  <span
                    className={`text-[10px] font-medium tabular-nums text-[#6B6B6B] transition-opacity ${
                      isSelected
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    {item.jobEntryCount}
                  </span>
                  <div className="flex h-[120px] w-full max-w-[44px] items-end justify-center sm:h-[135px]">
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-[6px] transition-all ${
                        isSelected
                          ? "bg-primary shadow-sm"
                          : "bg-primary/45 group-hover:bg-primary/80"
                      }`}
                    />
                  </div>
                  <span
                    className={`whitespace-nowrap text-[9px] sm:text-[10px] ${
                      isSelected
                        ? "font-semibold text-primary"
                        : "text-[#6B6B6B]"
                    }`}
                  >
                    {formatAxisDate(item.date)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function AmountRangesCard({
  ranges,
  loading,
}: {
  ranges: DashboardAmountRange[];
  loading: boolean;
}) {
  const maxCount = Math.max(...ranges.map((r) => r.jobEntryCount || 0), 1);

  return (
    <div className="flex h-full min-w-0 flex-col gap-3 rounded-[10px] border border-[#D5D5D5] bg-white p-3 sm:p-5">
      <div className="flex items-center gap-2">
        <BarChart3 className="size-4 shrink-0 text-[#0D9488]" />
        <h2 className="text-[14px] font-semibold text-black sm:text-[15px]">
          Amount Distribution
        </h2>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-7 w-full" />
          ))}
        </div>
      ) : ranges.length === 0 ? (
        <div className="flex h-[140px] items-center justify-center rounded-lg bg-[#F8FAFC] px-4 text-center text-[13px] text-[#848484] sm:h-[180px]">
          No amount range data.
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {ranges.map((r) => {
            const pct =
              r.jobEntryCount > 0
                ? Math.max(Math.round((r.jobEntryCount / maxCount) * 100), 6)
                : 0;

            return (
              <div key={r.range} className="flex min-w-0 flex-col gap-1">
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[12px]">
                  <span className="min-w-0 break-words font-medium text-[#334155]">
                    {r.range}
                  </span>
                  <span className="shrink-0 tabular-nums text-[#6B6B6B]">
                    <strong className="text-black">{r.jobEntryCount}</strong>{" "}
                    {r.jobEntryCount === 1 ? "job" : "jobs"} · AED{" "}
                    {formatAmount(r.totalAmount)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFEFEF]">
                  <div
                    style={{ width: `${pct}%` }}
                    className="h-full rounded-full bg-[#0D9488] transition-all"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BreakdownCard({
  title,
  icon,
  items,
  loading,
  emptyText,
  accentClass = "bg-primary",
  className = "",
}: {
  title: string;
  icon: ReactNode;
  items: {
    id: string;
    title: string;
    subtitle?: string;
    count: number;
    amount: number;
  }[];
  loading: boolean;
  emptyText: string;
  accentClass?: string;
  className?: string;
}) {
  const maxAmount = Math.max(...items.map((it) => it.amount || 0), 1);

  return (
    <div
      className={`flex min-w-0 flex-col gap-3 rounded-[10px] border border-[#D5D5D5] bg-white p-3 sm:p-5 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {icon}
          <h2 className="truncate text-[14px] font-semibold text-black sm:text-[15px]">
            {title}
          </h2>
        </div>
        <span className="shrink-0 text-[11px] font-medium text-[#848484]">
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex min-h-[100px] items-center justify-center rounded-lg bg-[#F8FAFC] px-4 text-center text-[12px] text-[#848484] sm:min-h-[120px]">
          {emptyText}
        </div>
      ) : (
        <ul className="flex max-h-[320px] flex-col gap-3 overflow-y-auto pr-1 sm:max-h-[360px]">
          {items.map((it) => {
            const pct =
              it.amount > 0
                ? Math.max(Math.round((it.amount / maxAmount) * 100), 6)
                : 0;

            return (
              <li key={it.id} className="flex min-w-0 flex-col gap-1">
                <div className="flex min-w-0 items-baseline justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-black">
                      {it.title}
                    </p>
                    {it.subtitle && (
                      <p className="truncate text-[11px] text-[#848484]">
                        {it.subtitle}
                      </p>
                    )}
                  </div>
                  <div className="max-w-[55%] shrink-0 text-right">
                    <p className="truncate text-[12px] font-semibold tabular-nums text-black sm:text-[13px]">
                      AED {formatAmount(it.amount)}
                    </p>
                    <p className="text-[11px] text-[#848484]">
                      {it.count} {it.count === 1 ? "job" : "jobs"}
                    </p>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEFEF]">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-full transition-all ${accentClass}`}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Skeleton className="h-[120px] w-full rounded-[10px] min-[400px]:h-[100px] lg:h-[84px]" />
      <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:gap-3 lg:grid-cols-4">
        <Skeleton className="h-[96px] w-full rounded-[10px] sm:h-[104px]" />
        <Skeleton className="h-[96px] w-full rounded-[10px] sm:h-[104px]" />
        <Skeleton className="h-[96px] w-full rounded-[10px] sm:h-[104px]" />
        <Skeleton className="h-[96px] w-full rounded-[10px] sm:h-[104px]" />
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <Skeleton className="h-[260px] w-full rounded-[10px] xl:col-span-7" />
        <Skeleton className="h-[260px] w-full rounded-[10px] xl:col-span-5" />
      </div>
    </div>
  );
}