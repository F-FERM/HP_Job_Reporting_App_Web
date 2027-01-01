import { CustomError } from "@/src/interfaces/error/customError.type";
import { AddJobFormPayload } from "@/src/interfaces/job-form/create.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { EditJobFormApi } from "../api/update";
import { JobFormData } from "@/src/components/job/AddJobFormDialogue";

export const useEditJobForm = ({
  form,
  onOpenChange,
}: {
  form: UseFormReturn<JobFormData>;
  onOpenChange: (open: boolean) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      id: string;
      value: Partial<AddJobFormPayload>;
    }) => {
      return await EditJobFormApi(data.id, data.value);
    },

    onSuccess: (_data, variables) => {
      toast.success("Job updated successfully");
      queryClient.invalidateQueries({ queryKey: ["jobformList"] });
      queryClient.invalidateQueries({
        queryKey: ["jobformById", variables.id],
      });

      form.reset();
      onOpenChange(false);
    },
    onError: (error: unknown) => {
      const errorData = error as CustomError;
      const errorMessage = errorData.message;
      toast.error(errorMessage);
    },
  });
};
