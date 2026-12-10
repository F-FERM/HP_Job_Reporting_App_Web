
import { AddUserPayload } from "@/src/interfaces/user/create.type";
import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";

export const EditUserApi = async (
  id: string,
  payload: AddUserPayload
) => {
  try {
    const response = await axiosInstance.patch(`/user/${id}`, payload);
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      throw error.response?.data || error;
    }
    throw error;
  }
};
