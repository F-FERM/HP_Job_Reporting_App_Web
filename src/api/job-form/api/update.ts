import { AddJobFormPayload } from "@/src/interfaces/job-form/create.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const EditJobFormApi = async (
  id: string,
  payload: Partial<AddJobFormPayload>,
) => {
  try {
    const response = await axiosInstance.patch(`/jobs/${id}`, payload);
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      throw error.response?.data || error;
    }
    throw error;
  }
};
