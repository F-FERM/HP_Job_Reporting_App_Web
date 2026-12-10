
import { AddPrivilegePayload } from "@/src/interfaces/privilege/create.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const AddPrivilegeApi = async (payload: AddPrivilegePayload) => {
  try {
    const response = await axiosInstance.post(`/privileges`, payload);
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      throw error.response?.data || error;
    }
    throw error;
  } 
};
