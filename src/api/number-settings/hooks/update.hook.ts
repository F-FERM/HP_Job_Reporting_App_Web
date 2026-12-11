import { UpdateNumberSettingPayload } from "@/src/interfaces/number-settings/numberSetting.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { UpdateNumberSettingApi } from "../api/update";

export const useUpdateNumberSetting = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateNumberSettingPayload;
    }) => {
      return await UpdateNumberSettingApi(id, payload);
    },
    onSuccess: (res, variables) => {
      toast.success(res?.message || "Number settings updated successfully");
      queryClient.invalidateQueries({ queryKey: ["numberSettings"] });
      queryClient.invalidateQueries({
        queryKey: ["numberSettingById", variables.id],
      });
    },
    onError: (error: unknown) => {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to update number settings";
      toast.error(message);
    },
  });
};
