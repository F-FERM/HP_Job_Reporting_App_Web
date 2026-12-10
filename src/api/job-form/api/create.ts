
import { AddJobFormPayload } from "@/src/interfaces/job-form/create.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const AddJobFormApi = async (payload: AddJobFormPayload) => {
  try {
    const response = await axiosInstance.post(`/jobs`, payload);
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      throw error.response?.data || error;
    }
    throw error;
  } 
};
