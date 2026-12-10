import { CustomError } from "@/src/interfaces/error/customError.type";
import { AddJobNamesPayload } from "@/src/interfaces/job-names/create.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { EditJobNamesApi } from "../api/update";
import { JobNameFormData } from "@/src/components/job-names/AddJobNameDialogue";


export const useEditJobNames = ({
  form,
  onOpenChange,
}: {
  form: UseFormReturn<JobNameFormData>;
  onOpenChange: (open: boolean) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { id: string; value: AddJobNamesPayload }) => {
      return await EditJobNamesApi(data.id, data.value);
    },

    onSuccess: (_data, variables) => {
      toast.success("Job Name updated successfully");
      queryClient.invalidateQueries({ queryKey: ["jobnameList"] });
      queryClient.invalidateQueries({
        queryKey: ["jobnameById", variables.id],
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
