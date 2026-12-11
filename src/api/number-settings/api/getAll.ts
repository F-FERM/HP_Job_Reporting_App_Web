import { ListNumberSettingsResponse } from "@/src/interfaces/number-settings/numberSetting.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const ListNumberSettingsApi = async () => {
  try {
    const response = await axiosInstance.get<ListNumberSettingsResponse>(
      "/number-settings",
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
