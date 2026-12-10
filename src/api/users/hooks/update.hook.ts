import { CustomError } from "@/src/interfaces/error/customError.type";
import { AddUserPayload } from "@/src/interfaces/user/create.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { EditUserApi } from "../api/update";
import { UserFormData } from "@/src/components/users/AddUserDialogue";


export const useEditUser = ({
  form,
  onOpenChange,
}: {
  form: UseFormReturn<UserFormData>;
  onOpenChange: (open: boolean) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { id: string; value: AddUserPayload }) => {
      return await EditUserApi(data.id, data.value);
    },

    onSuccess: (_data, variables) => {
      toast.success("User updated successfully");
      queryClient.invalidateQueries({ queryKey: ["userList"] });
      queryClient.invalidateQueries({
        queryKey: ["userById", variables.id],
      });
    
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
