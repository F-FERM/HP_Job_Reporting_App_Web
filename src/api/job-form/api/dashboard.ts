import {
  JobsDashboardParams,
  JobsDashboardResponse,
} from "@/src/interfaces/job-form/dashboard.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const GetJobsDashboardApi = async (params: JobsDashboardParams) => {
  try {
    const query = new URLSearchParams();
    if (params.startDate) query.append("startDate", params.startDate);
    if (params.endDate) query.append("endDate", params.endDate);

    const qs = query.toString();
    const response = await axiosInstance.get<JobsDashboardResponse>(
      qs ? `/jobs/dashboard?${qs}` : "/jobs/dashboard",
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
