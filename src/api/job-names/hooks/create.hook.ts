

import { CustomError } from "@/src/interfaces/error/customError.type";
import { AddJobNamesPayload } from "@/src/interfaces/job-names/create.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { AddJobNamesApi } from "../api/create";
import { JobNameFormData } from "@/src/components/job-names/AddJobNameDialogue";


export const useAddJobNames = ({
  form,
  onOpenChange,
}: {
  form: UseFormReturn<JobNameFormData>;
  onOpenChange: (open: boolean) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (value: AddJobNamesPayload) => {
      return await AddJobNamesApi(value);
    },

    onSuccess: (_data: { api_id: number }) => {
      toast.success("Job Name created successfully");
      queryClient.invalidateQueries({ queryKey: ["jobnameList"] });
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
