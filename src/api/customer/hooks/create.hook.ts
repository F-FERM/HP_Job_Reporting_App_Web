

import { AddCustomerPayload } from "@/src/interfaces/customer/create.type";
import { CustomError } from "@/src/interfaces/error/customError.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { AddCustomerApi } from "../api/create";
import { CustomerFormData } from "@/src/components/customer/AddCustomerDialogue";


export interface CreatedOption {
  _id: string;
  name: string;
}

export const extractCreated = (data: unknown, fallbackName: string): CreatedOption | null => {
  const record =
    data && typeof data === "object" && "data" in data && data.data && typeof data.data === "object"
      ? data.data
      : data;
  if (
    record &&
    typeof record === "object" &&
    "_id" in record &&
    typeof record._id === "string"
  ) {
    const name =
      "name" in record && typeof record.name === "string" && record.name
        ? record.name
        : fallbackName;
    return { _id: record._id, name };
  }
  return null;
};

export const useAddCustomer = ({
  form,
  onOpenChange,
  onCreated,
}: {
  form: UseFormReturn<CustomerFormData>;
  onOpenChange: (open: boolean) => void;
  onCreated?: (item: CreatedOption) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (value: AddCustomerPayload) => {
      return await AddCustomerApi(value);
    },

    onSuccess: (data: unknown, variables) => {
      toast.success("Customer created successfully");
      queryClient.invalidateQueries({ queryKey: ["customerList"] });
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
