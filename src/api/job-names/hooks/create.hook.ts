

import { CustomError } from "@/src/interfaces/error/customError.type";
import { AddJobNamesPayload } from "@/src/interfaces/job-names/create.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { AddJobNamesApi } from "../api/create";
import { JobNameFormData } from "@/src/components/job-names/AddJobNameDialogue";


import { CreatedOption, extractCreated } from "@/src/api/customer/hooks/create.hook";

export const useAddJobNames = ({
  form,
  onOpenChange,
  onCreated,
}: {
  form: UseFormReturn<JobNameFormData>;
  onOpenChange: (open: boolean) => void;
  onCreated?: (item: CreatedOption) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (value: AddJobNamesPayload) => {
      return await AddJobNamesApi(value);
    },

    onSuccess: (data: unknown, variables) => {
      toast.success("Job Name created successfully");
      queryClient.invalidateQueries({ queryKey: ["jobnameList"] });
      const created = extractCreated(
        data,
        variables.name,
        variables.code,
        variables.amount,
      );
      if (created) onCreated?.(created);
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
