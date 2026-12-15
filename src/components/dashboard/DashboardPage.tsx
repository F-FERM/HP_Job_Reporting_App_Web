"use client";

import { GetJobsDashboardApi } from "@/src/api/job-form/api/dashboard";
import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import { DashboardDailyTrendItem } from "@/src/interfaces/job-form/dashboard.type";
import { formatAmount } from "@/src/utility/JobForm";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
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
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import dashboardIcon from "../../../public/icons/dashboad.png";
import NoPermission from "../common/NoPermission";
import PageHeader from "../common/PageHeader";
import ErrorHandling from "../Error/ErrorHandling";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Skeleton } from "../ui/skeleton";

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

/** First and last day of the current month */
const getCurrentMonthRange = () => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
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
// text-base below sm stops iOS Safari from zooming on focus
const dateInputCls =
  "block h-10 w-full min-w-0 max-w-full appearance-none rounded-lg border-[#D5D5D5] bg-white px-3 text-base text-black focus-visible:border-primary sm:h-9 sm:text-[13px] [&::-webkit-date-and-time-value]:text-left [&::-webkit-datetime-edit]:p-0";
const thCls =
  "sticky top-0 z-10 bg-[#EAEFF5] px-3 py-3 text-left text-[12px] font-semibold whitespace-nowrap text-[#1E293B] shadow-[0_1px_0_#D5D5D5] sm:px-4";
const tdCls = "px-3 py-3 align-top sm:px-4";
// Lets very long unbroken names or amounts wrap instead of overflowing
const wrapCls = "min-w-0 [overflow-wrap:anywhere]";

/* ───────────────────────── Page ───────────────────────── */

export default function DashboardPage() {
  const router = useRouter();
  const summaryPerm = usePermissions(MODULES.REPORT_SUMMARY);
  const dailyTrendPerm = usePermissions(MODULES.REPORT_DAILY_TREND);
  const byLocationPerm = usePermissions(MODULES.REPORT_BY_LOCATION);
  const byCustomerPerm = usePermissions(MODULES.REPORT_BY_CUSTOMER);
  const byUserPerm = usePermissions(MODULES.REPORT_BY_USER);
  const recentEntriesPerm = usePermissions(MODULES.REPORT_RECENT_ENTRIES);
  const { canRead: canReadJobEntry } = usePermissions(MODULES.JOB_ENTRY_FORM);

  const isLoaded = summaryPerm.isLoaded;
  const hasAnyDashboardAccess =
    summaryPerm.hasAccess ||
    dailyTrendPerm.hasAccess ||
    byLocationPerm.hasAccess ||
    byCustomerPerm.hasAccess ||
    byUserPerm.hasAccess ||
    recentEntriesPerm.hasAccess;

  const canViewSummary = summaryPerm.canRead;
  const canViewDailyTrend = dailyTrendPerm.canRead;
  const canViewByLocation = byLocationPerm.canRead;
  const canViewByCustomer = byCustomerPerm.canRead;
  const canViewByUser = byUserPerm.canRead;
  const canViewRecentEntries = recentEntriesPerm.canRead;

  const visibleBreakdownCount =
    Number(canViewByLocation) +
    Number(canViewByCustomer) +
    Number(canViewByUser);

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

  const canViewDashboard =
    canViewSummary ||
    canViewDailyTrend ||
    canViewByLocation ||
    canViewByCustomer ||
    canViewByUser ||
    canViewRecentEntries;

  const {
    data: res,
    isLoading,
    isPlaceholderData,
    isError,
    error,
  } = useQuery({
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
  const recentEntries = dashboard?.recentEntries ?? [];

  const fadeCls = isPlaceholderData ? "opacity-60" : "";

  if (isLoaded && !hasAnyDashboardAccess) {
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
          {/* Date filter */}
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
                  onChange={(e) =>
                    setCustomRange({ start: e.target.value, end: endDate })
                  }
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
                  onChange={(e) =>
                    setCustomRange({ start: startDate, end: e.target.value })
                  }
                  className={dateInputCls}
                />
              </div>
            </div>
          </section>

          {/* KPI cards (Report: Summary) */}
          {canViewSummary && (
            <section
              className={`grid min-w-0 grid-cols-1 gap-2.5 transition-opacity min-[400px]:grid-cols-2 sm:gap-3 lg:grid-cols-4 ${fadeCls}`}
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
          )}

          {/* Daily trend bar chart (Report: Daily Trend) */}
          {canViewDailyTrend && (
            <section className={`min-w-0 transition-opacity ${fadeCls}`}>
              <DailyTrendCard items={dailyTrend} loading={isLoading} />
            </section>
          )}

          {/* Breakdowns (By Location / By Customer / By User) */}
          {visibleBreakdownCount > 0 && (
            <section
              className={`grid min-w-0 grid-cols-1 gap-3 transition-opacity ${
                visibleBreakdownCount === 1
                  ? ""
                  : visibleBreakdownCount === 2
                    ? "md:grid-cols-2"
                    : "md:grid-cols-2 xl:grid-cols-3"
              } ${fadeCls}`}
            >
              {canViewByLocation && (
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
              )}
              {canViewByCustomer && (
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
              )}
              {canViewByUser && (
                <BreakdownCard
                  title="By User"
                  icon={<UserCheck className="size-4 text-[#4F46E5]" />}
                  loading={isLoading}
                  emptyText="No user data for this period."
                  accentClass="bg-[#4F46E5]"
                  className={
                    visibleBreakdownCount === 3
                      ? "md:col-span-2 xl:col-span-1"
                      : ""
                  }
                  items={byUser.map((u) => ({
                    id: u._id,
                    title: u.name || u.username || "Unknown",
                    subtitle: u.username ? `@${u.username}` : undefined,
                    count: u.jobEntryCount,
                    amount: u.finalTotalAmount,
                  }))}
                />
              )}
            </section>
          )}

          {/* Recent entries (Report: Recent Entries) */}
          {canViewRecentEntries && (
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

              {/* One table for all screens: scrolls left-right and top-bottom */}
              <div
                tabIndex={0}
                role="region"
                aria-label="Recent entries table"
                className="max-h-[420px] w-full overflow-auto overscroll-x-contain [-webkit-overflow-scrolling:touch] sm:max-h-[480px]"
              >
                <table className="w-full min-w-[820px] border-separate border-spacing-0 text-[12px] text-[#334155] lg:text-[13px]">
                  <thead>
                    <tr>
                      <th className={thCls}>Date</th>
                      <th className={thCls}>Book Serial No</th>
                      <th className={thCls}>Customer</th>
                      <th className={thCls}>Location</th>
                      <th className={thCls}>Created By</th>
                      <th className={`${thCls} !text-right`}>Final Total</th>
                    </tr>
                  </thead>
                  <tbody className="[&_td]:border-b [&_td]:border-[#EFEFEF]">
                    {isLoading ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <tr key={i}>
                          {Array.from({ length: 6 }).map((__, c) => (
                            <td key={c} className={tdCls}>
                              <Skeleton className="h-4 w-full min-w-[70px]" />
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : recentEntries.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-[#848484]">
                          {/* stays in view while the table is scrolled sideways */}
                          <span className="sticky left-4">
                            No recent entries found.
                          </span>
                        </td>
                      </tr>
                    ) : (
                      recentEntries.map((entry) => (
                        <tr
                          key={entry._id}
                          onClick={
                            canReadJobEntry
                              ? () =>
                                  router.push(
                                    `/job-reporting/job-entry/${entry._id}`,
                                  )
                              : undefined
                          }
                          className={`even:bg-[#F8FAFC] ${
                            canReadJobEntry
                              ? "cursor-pointer hover:bg-[#EDF2FF]/60"
                              : ""
                          }`}
                        >
                          <td className={`${tdCls} whitespace-nowrap`}>
                            {formatDateShort(entry.date)}
                          </td>
                          <td
                            className={`${tdCls} whitespace-nowrap font-medium text-black`}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              {entry.bookSerialNo || "-"}
                              {canReadJobEntry && (
                                <ExternalLink className="size-3 shrink-0 text-[#848484]" />
                              )}
                            </span>
                          </td>
                          <td className={`${tdCls} font-medium text-black`}>
                            <div className="w-[180px] [overflow-wrap:anywhere]">
                              {entry.customerName || "-"}
                            </div>
                          </td>
                          <td className={tdCls}>
                            <div className="w-[140px] [overflow-wrap:anywhere]">
                              {entry.locationName || "-"}
                            </div>
                          </td>
                          <td className={tdCls}>
                            <div className="w-[120px] [overflow-wrap:anywhere]">
                              {entry.creatorName || "-"}
                            </div>
                          </td>
                          <td
                            className={`${tdCls} whitespace-nowrap text-right font-semibold tabular-nums text-black`}
                          >
                            AED {formatAmount(entry.finalTotalAmount)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/* ───────────────────────── KPI card ───────────────────────── */

const KPI_TONES = {
  blue: { wrap: "border-[#D4E0FF] bg-[#EDF2FF]", value: "text-primary" },
  indigo: { wrap: "border-[#C7D2FE] bg-[#EEF2FF]", value: "text-[#4338CA]" },
  teal: { wrap: "border-[#BDEEE0] bg-[#E6F7F2]", value: "text-[#0D9488]" },
  amber: { wrap: "border-[#FDE68A] bg-[#FEF3C7]/60", value: "text-[#B45309]" },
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
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/80">
          {icon}
        </span>
      </div>
      {loading ? (
        <Skeleton className="h-7 w-28 max-w-full" />
      ) : (
        <p
          className={`${wrapCls} text-[17px] font-bold leading-tight tabular-nums sm:text-[20px] xl:text-[22px] ${styles.value}`}
        >
          {value}
        </p>
      )}
      <span className={`${wrapCls} text-[10px] text-[#6B6B6B] sm:text-[11px]`}>
        {subLabel}
      </span>
    </div>
  );
}

/* ───────────────────────── Daily trend chart ───────────────────────── */

const compactNumber = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Round Y-axis ticks, shared by the pinned axis and the scrolling chart */
const getTicks = (max: number) => {
  const raw = Math.max(max, 1) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * pow >= raw) ?? 10) * pow;
  return [0, 1, 2, 3, 4].map((i) => i * step);
};

const CHART_MARGIN = { top: 8, right: 4, bottom: 0, left: 0 };
const X_AXIS_HEIGHT = 28;

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: DashboardDailyTrendItem }[];
}) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;
  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-[12px] shadow-md">
      <p className="font-semibold text-black">{formatDateShort(item.date)}</p>
      <p className="whitespace-nowrap font-semibold tabular-nums text-primary">
        AED {formatAmount(item.finalTotalAmount)}
      </p>
      <p className="text-[#6B6B6B]">
        {item.jobEntryCount} {item.jobEntryCount === 1 ? "job" : "jobs"}
      </p>
    </div>
  );
}

function DailyTrendCard({
  items,
  loading,
}: {
  items: DashboardDailyTrendItem[];
  loading: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const ticks = getTicks(
    Math.max(...items.map((it) => it.finalTotalAmount || 0), 0),
  );
  const domain: [number, number] = [0, ticks[ticks.length - 1]];

  // On narrow screens, start at the latest day
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [items, loading]);

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-[10px] border border-[#D5D5D5] bg-white p-3 sm:p-5">
      <div>
        <div className="flex items-center gap-2">
          <TrendingUp className="size-4 shrink-0 text-primary" />
          <h2 className="text-[14px] font-semibold text-black sm:text-[15px]">
            Daily Trend
          </h2>
        </div>
        <p className="mt-1 text-[12px] text-[#848484]">
          Final total per day. Tap or hover a bar for details.
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-[260px] w-full rounded-lg sm:h-[300px]" />
      ) : items.length === 0 ? (
        <div className="flex h-[260px] items-center justify-center rounded-lg bg-[#F8FAFC] px-4 text-center text-[13px] text-[#848484] sm:h-[300px]">
          No trend data for the selected date range.
        </div>
      ) : (
        <div className="flex h-[260px] min-w-0 sm:h-[300px]">
          {/* Pinned Y axis, stays visible while bars scroll */}
          <div className="h-full w-[46px] shrink-0 text-[11px]" aria-hidden>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={items} margin={{ ...CHART_MARGIN, right: 0 }}>
                <XAxis
                  dataKey="date"
                  height={X_AXIS_HEIGHT}
                  tick={false}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  width={46}
                  ticks={ticks}
                  domain={domain}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => compactNumber.format(v)}
                />
                <Bar dataKey="finalTotalAmount" fill="transparent" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div
            ref={scrollRef}
            className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden text-[11px] [-webkit-overflow-scrolling:touch]"
          >
            <div className="h-full" style={{ minWidth: items.length * 40 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={items} margin={CHART_MARGIN}>
                  <CartesianGrid
                    vertical={false}
                    strokeDasharray="3 3"
                    stroke="#eceef2"
                  />
                  <XAxis
                    dataKey="date"
                    height={X_AXIS_HEIGHT}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={4}
                    tickFormatter={formatAxisDate}
                  />
                  <YAxis hide ticks={ticks} domain={domain} />
                  <Tooltip
                    content={<TrendTooltip />}
                    cursor={{ fill: "#F1F5F9" }}
                  />
                  {/* text-primary + currentColor follows your theme colour */}
                  <Bar
                    dataKey="finalTotalAmount"
                    className="text-primary"
                    fill="currentColor"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Breakdown card ───────────────────────── */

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
  const sorted = [...items].sort((a, b) => (b.amount || 0) - (a.amount || 0));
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
        <div className="flex min-h-[100px] items-center justify-center rounded-lg bg-[#F8FAFC] px-4 text-center text-[12px] text-[#848484]">
          {emptyText}
        </div>
      ) : (
        <ul
          tabIndex={0}
          aria-label={title}
          className="flex max-h-[320px] flex-col gap-3 overflow-y-auto pr-2 [-webkit-overflow-scrolling:touch] sm:max-h-[380px]"
        >
          {sorted.map((it) => {
            const pct =
              it.amount > 0
                ? Math.max(Math.round((it.amount / maxAmount) * 100), 4)
                : 0;

            return (
              <li key={it.id} className="flex min-w-0 flex-col gap-1.5">
                {/* Full name on its own line, so it never gets cut off */}
                <div>
                  <p
                    className={`${wrapCls} text-[13px] font-medium text-black`}
                  >
                    {it.title}
                  </p>
                  {it.subtitle && (
                    <p className={`${wrapCls} text-[11px] text-[#848484]`}>
                      {it.subtitle}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span className="text-[11px] text-[#848484]">
                    {it.count} {it.count === 1 ? "job" : "jobs"}
                  </span>
                  <span
                    className={`${wrapCls} ml-auto text-right text-[13px] font-semibold tabular-nums text-black`}
                  >
                    AED {formatAmount(it.amount)}
                  </span>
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

/* ───────────────────────── Page skeleton ───────────────────────── */

function DashboardSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Skeleton className="h-[120px] w-full rounded-[10px] min-[400px]:h-[100px] lg:h-[84px]" />
      <div className="grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2 sm:gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[104px] w-full rounded-[10px]" />
        ))}
      </div>
      <Skeleton className="h-[330px] w-full rounded-[10px]" />
    </div>
  );
}