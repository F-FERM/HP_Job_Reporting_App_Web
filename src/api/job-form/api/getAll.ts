
import { ListJobFormResponse } from "@/src/interfaces/job-form/getAll.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export interface JobFilterParams {
  search?: string;
  page?: number;
  limit?: number;
  dateFrom?: string;
  dateTo?: string;
  customerId?: string;
  locationId?: string;
  userId?: string;
  jobCardNumber?: string;
  jobCode?: string;
  lpoNumber?: string;
}

export type GetCategoryRequest = JobFilterParams;

/** Build query string for `/jobs` and `/jobs/export/csv`, omitting empty values. */
export const buildJobQueryParams = (params: JobFilterParams): URLSearchParams => {
  const query = new URLSearchParams();

  if (params.search?.trim()) query.append("search", params.search.trim());
  if (params.page) query.append("page", params.page.toString());
  if (params.limit) query.append("limit", params.limit.toString());
  if (params.dateFrom) query.append("dateFrom", params.dateFrom);
  if (params.dateTo) query.append("dateTo", params.dateTo);
  if (params.customerId) query.append("customerId", params.customerId);
  if (params.locationId) query.append("locationId", params.locationId);
  if (params.userId) query.append("userId", params.userId);
  if (params.jobCardNumber?.trim()) query.append("jobCardNumber", params.jobCardNumber.trim());
  if (params.jobCode?.trim()) query.append("jobCode", params.jobCode.trim());
  if (params.lpoNumber?.trim()) query.append("lpoNumber", params.lpoNumber.trim());

  return query;
};

export const ListJobFormApi = async (params: JobFilterParams) => {
  try {
    const query = buildJobQueryParams(params);
    const qs = query.toString();
    const response = await axiosInstance.get<ListJobFormResponse>(
      qs ? `/jobs?${qs}` : "/jobs",
    );
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiError = error.response?.data;

      const normalizedError = new Error(
        apiError?.error || apiError?.message || error.message,
      );

      (normalizedError as Error & { statusCode?: number; raw?: unknown }).statusCode =
        apiError?.statusCode;
      (normalizedError as Error & { statusCode?: number; raw?: unknown }).raw =
        apiError;

      throw normalizedError;
    }
    throw error;
  }
};
