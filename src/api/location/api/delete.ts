import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const DeleteLocationApi = async (id: string) => {
  try {
    const response = await axiosInstance.delete(`/locations/${id}`);
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      throw error.response?.data || error;
    }
    throw error;
  }
};
