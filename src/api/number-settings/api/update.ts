import {
  UpdateNumberSettingPayload,
  UpdateNumberSettingResponse,
} from "@/src/interfaces/number-settings/numberSetting.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const UpdateNumberSettingApi = async (
  id: string,
  payload: UpdateNumberSettingPayload,
) => {
  try {
    const response = await axiosInstance.patch<UpdateNumberSettingResponse>(
      `/number-settings/${id}`,
      payload,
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
