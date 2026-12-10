
import { ListJobNamesByIdResponse } from "@/src/interfaces/job-names/getById.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const ListJobNamesByIdApi = async (id: string) => {
  try {
    const response = await axiosInstance.get<ListJobNamesByIdResponse>(
      `/job-names
/${id}`
    );
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiError = error.response?.data;

      const normalizedError = new Error(apiError?.error);

      (normalizedError as any).statusCode = apiError?.statusCode;
      (normalizedError as any).raw = apiError;

      throw normalizedError;
    }
    throw error;
  }
};
