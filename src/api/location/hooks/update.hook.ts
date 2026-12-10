import { CustomError } from "@/src/interfaces/error/customError.type";
import { AddLocationsPayload } from "@/src/interfaces/locations/create.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { EditLocationApi } from "../api/update";
import { LocationFormData } from "@/src/components/location/AddLocationDialogue";


export const useEditLocation = ({
  form,
  onOpenChange,
}: {
  form: UseFormReturn<LocationFormData>;
  onOpenChange: (open: boolean) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { id: string; value: AddLocationsPayload }) => {
      return await EditLocationApi(data.id, data.value);
    },

    onSuccess: (_data, variables) => {
      toast.success("Location updated successfully");
      queryClient.invalidateQueries({ queryKey: ["locationList"] });
      queryClient.invalidateQueries({
        queryKey: ["locationById", variables.id],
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
