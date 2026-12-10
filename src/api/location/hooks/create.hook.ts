

import { CustomError } from "@/src/interfaces/error/customError.type";
import { AddLocationsPayload } from "@/src/interfaces/locations/create.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { AddLocationApi } from "../api/create";
import { LocationFormData } from "@/src/components/location/AddLocationDialogue";


export const useAddLocation = ({
  form,
  onOpenChange,
}: {
  form: UseFormReturn<LocationFormData>;
  onOpenChange: (open: boolean) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (value: AddLocationsPayload) => {
      return await AddLocationApi(value);
    },

    onSuccess: (_data: { api_id: number }) => {
      toast.success("Location created successfully");
      queryClient.invalidateQueries({ queryKey: ["locationList"] });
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
