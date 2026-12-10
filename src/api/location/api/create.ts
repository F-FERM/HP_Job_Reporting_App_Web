
import { AddLocationsPayload } from "@/src/interfaces/locations/create.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const AddLocationApi = async (payload: AddLocationsPayload) => {
  try {
    const response = await axiosInstance.post(`/locations`, payload);
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      throw error.response?.data || error;
    }
    throw error;
  } 
};
