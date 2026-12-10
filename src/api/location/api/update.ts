
import { AddLocationsPayload } from "@/src/interfaces/locations/create.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const EditLocationApi = async (
  id: string,
  payload: AddLocationsPayload
) => {
  try {
    const response = await axiosInstance.patch(`/locations/${id}`, payload);
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      throw error.response?.data || error;
    }
    throw error;
  }
};
