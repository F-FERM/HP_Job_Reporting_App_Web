

import { CustomError } from "@/src/interfaces/error/customError.type";
import { AddLocationsPayload } from "@/src/interfaces/locations/create.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { AddLocationApi } from "../api/create";
import { LocationFormData } from "@/src/components/location/AddLocationDialogue";


import { CreatedOption, extractCreated } from "@/src/api/customer/hooks/create.hook";

export const useAddLocation = ({
  form,
  onOpenChange,
  onCreated,
}: {
  form: UseFormReturn<LocationFormData>;
  onOpenChange: (open: boolean) => void;
  onCreated?: (item: CreatedOption) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (value: AddLocationsPayload) => {
      return await AddLocationApi(value);
    },

    onSuccess: (data: unknown, variables) => {
      toast.success("Location created successfully");
      queryClient.invalidateQueries({ queryKey: ["locationList"] });
      const created = extractCreated(data, variables.name);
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
