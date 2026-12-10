
import { AddJobNamesPayload } from "@/src/interfaces/job-names/create.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const EditJobNamesApi = async (
  id: string,
  payload: AddJobNamesPayload
) => {
  try {
    const response = await axiosInstance.patch(`/job-names/${id}`, payload);
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      throw error.response?.data || error;
    }
    throw error;
  }
};
