

import { CustomError } from "@/src/interfaces/error/customError.type";
import { AddJobFormPayload } from "@/src/interfaces/job-form/create.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { AddJobFormApi } from "../api/create";
import { JobFormData } from "@/src/components/job/AddJobFormDialogue";


export const useAddJobForm = ({
  form,
  onOpenChange,
}: {
  form: UseFormReturn<JobFormData>;
  onOpenChange: (open: boolean) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (value: AddJobFormPayload) => {
      return await AddJobFormApi(value);
    },

    onSuccess: (_data: { api_id: number }) => {
      toast.success("Job created successfully");
      queryClient.invalidateQueries({ queryKey: ["jobformList"] });
      queryClient.invalidateQueries({ queryKey: ["numberSettings"] });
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
