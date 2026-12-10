

import { CustomError } from "@/src/interfaces/error/customError.type";
import { AddUserPayload } from "@/src/interfaces/user/create.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { AddUserApi } from "../api/create";
import { UserFormData } from "@/src/components/users/AddUserDialogue";


export const useAddUser = ({
  form,
  onOpenChange,
}: {
  form: UseFormReturn<UserFormData>;
  onOpenChange: (open: boolean) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (value: AddUserPayload) => {
      return await AddUserApi(value);
    },

    onSuccess: (_data: { api_id: number }) => {
      toast.success("User created successfully");
      queryClient.invalidateQueries({ queryKey: ["userList"] });
      form.reset();
      onOpenChange(false);
    },
    onError: (error: unknown) => {
      const errorData = error as CustomError;
      const errorMessage =  errorData.message;
      toast.error(errorMessage);
    },
  });
};
