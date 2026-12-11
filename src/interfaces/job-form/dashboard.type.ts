export interface DashboardFilters {
  startDate: string | null;
  endDate: string | null;
}

export interface DashboardSummary {
  baseAmount: number;
  taxableAmount: number;
  vatAmount: number;
  finalTotalAmount: number;
  jobEntryCount: number;
}

export interface DashboardDailyTrendItem {
  date: string;
  jobEntryCount: number;
  finalTotalAmount: number;
}

export interface DashboardLocationBreakdown {
  _id: string;
  name: string;
  jobEntryCount: number;
  finalTotalAmount: number;
}

export interface DashboardCustomerBreakdown {
  _id: string;
  name: string;
  jobEntryCount: number;
  finalTotalAmount: number;
}

export interface DashboardUserBreakdown {
  _id: string;
  name: string;
  username: string;
  jobEntryCount: number;
  finalTotalAmount: number;
}

export interface DashboardAmountRange {
  range: string;
  jobEntryCount: number;
  totalAmount: number;
  averageAmount: number;
}

export interface DashboardRecentEntry {
  _id: string;
  date: string;
  finalTotalAmount: number;
  bookSerialNo: string;
  customerName: string;
  locationName: string;
  creatorName: string;
}

export interface JobsDashboardData {
  summary: DashboardSummary;
  dailyTrend: DashboardDailyTrendItem[];
  byLocation: DashboardLocationBreakdown[];
  byCustomer: DashboardCustomerBreakdown[];
  byUser: DashboardUserBreakdown[];
  amountRanges: DashboardAmountRange[];
  recentEntries: DashboardRecentEntry[];
}

export interface JobsDashboardResponse {
  success: boolean;
  message: string;
  filters: DashboardFilters;
  data: JobsDashboardData;
  statusCode: number;
}

export interface JobsDashboardParams {
  startDate?: string;
  endDate?: string;
}
