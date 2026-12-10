

import { CustomError } from "@/src/interfaces/error/customError.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AddPrivilegePayload } from "@/src/interfaces/privilege/create.type";
import { AddPrivilegeApi } from "../api/create";


export const useAddPrivilege = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (value: AddPrivilegePayload) => {
      return await AddPrivilegeApi(value);
    },

    onSuccess: (_data: { api_id: number }) => {
      toast.success("Privilege created successfully");
      queryClient.invalidateQueries({ queryKey: ["privilegeList"] });
     
    },
    onError: (error: unknown) => {
      const errorData = error as CustomError;
      const errorMessage =  errorData.message;
      toast.error(errorMessage);
    },
  });
};
