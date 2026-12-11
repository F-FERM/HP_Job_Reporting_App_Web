"use client";

import { GetNumberSettingByIdApi } from "@/src/api/number-settings/api/getById";
import { ListNumberSettingsApi } from "@/src/api/number-settings/api/getAll";
import { useUpdateNumberSetting } from "@/src/api/number-settings/hooks/update.hook";
import {
  NumberSetting,
  NumberSettingMode,
  UpdateNumberSettingPayload,
} from "@/src/interfaces/number-settings/numberSetting.type";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Form } from "../ui/form";
import { Input } from "../ui/input";
import { LoadingButton } from "../ui/LoadinButton";

const numberSettingsSchema = z.object({
  mode: z.enum(["Auto", "Manual"]),
  prefix: z.string().max(30, "Prefix must be at most 30 characters"),
  nextNumber: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d+$/.test(v), {
      message: "Next number must contain digits only",
    }),
});

type NumberSettingsFormValues = z.infer<typeof numberSettingsSchema>;

interface NumberSettingModalProps {
  open: boolean;
  onClose: () => void;
  settingId?: string;
  onSaveSuccess?: (result: {
    mode: NumberSettingMode;
    serialNumber: string;
  }) => void;
  title?: string;
  description?: string;
  radioName?: string;
  autoLabel?: string;
  prefixPlaceholder?: string;
}

export default function NumberSettingModal({
  open,
  onClose,
  settingId,
  onSaveSuccess,
  title = "Configure Serial Number Preferences",
  description = "Your serial numbers are set to auto-generate mode. Change the prefix and next number or switch to manual entry.",
  radioName = "serialNumberMode",
  autoLabel = "Continue auto-generating serial numbers",
  prefixPlaceholder = "DOC-",
}: NumberSettingModalProps) {
  const form = useForm<NumberSettingsFormValues>({
    resolver: zodResolver(numberSettingsSchema),
    defaultValues: { mode: "Auto", prefix: "", nextNumber: "" },
  });

  // Fetch list when no settingId is provided yet
  const { data: listRes, isLoading: isListLoading } = useQuery({
    queryKey: ["numberSettings"],
    queryFn: ListNumberSettingsApi,
    enabled: open && !settingId,
  });

  const resolvedId = settingId || listRes?.data?.[0]?._id || "";

  // Fetch latest record by id
  const { data: byIdRes, isLoading: isDetailLoading } = useQuery({
    queryKey: ["numberSettingById", resolvedId],
    queryFn: () => GetNumberSettingByIdApi(resolvedId),
    enabled: open && !!resolvedId,
  });

  const setting: NumberSetting | undefined =
    byIdRes?.data ?? listRes?.data?.[0];

  const { mutate: updateNumberSetting, isPending } = useUpdateNumberSetting();

  // Sync form values & mode when settings load or modal opens
  useEffect(() => {
    if (!open || !setting) return;

    const nextMode: NumberSettingMode =
      setting.mode === "Manual" ? "Manual" : "Auto";
    form.reset({
      mode: nextMode,
      prefix: setting.prefix ?? "DOC-",
      nextNumber: String(setting.nextNumberRaw ?? setting.nextNumber ?? "0001"),
    });
  }, [open, setting, form]);

  const handleModeChange = (auto: boolean) => {
    form.setValue("mode", auto ? "Auto" : "Manual");
    form.clearErrors();

    if (auto && setting) {
      form.setValue("prefix", setting.prefix ?? "DOC-");
      form.setValue(
        "nextNumber",
        String(setting.nextNumberRaw ?? setting.nextNumber ?? "0001"),
      );
    }
  };

  const localAuto =
    (useWatch({ control: form.control, name: "mode" }) ?? "Auto") !== "Manual";
  const watchPrefix = useWatch({ control: form.control, name: "prefix" }) ?? "";
  const watchNext =
    useWatch({ control: form.control, name: "nextNumber" }) ?? "";

  const handleSubmit = (values: NumberSettingsFormValues) => {
    if (!resolvedId) return;

    const trimmedNext = values.nextNumber.trim();
    if (localAuto && !trimmedNext) {
      form.setError("nextNumber", {
        type: "manual",
        message: "Next number is required in Auto mode",
      });
      return;
    }

    const rawNext =
      trimmedNext ||
      String(setting?.nextNumberRaw ?? setting?.nextNumber ?? "1");

    const payload: UpdateNumberSettingPayload = {
      prefix: values.prefix ?? "",
      nextNumber: Number(rawNext) || 1,
      nextNumberRaw: rawNext,
      mode: localAuto ? "Auto" : "Manual",
    };

    updateNumberSetting(
      { id: resolvedId, payload },
      {
        onSuccess: (res) => {
          const saved = res?.data;
          const nextMode = saved?.mode ?? payload.mode;
          const nextSerial = `${saved?.prefix ?? payload.prefix}${
            saved?.nextNumberRaw ?? payload.nextNumberRaw
          }`;
          onSaveSuccess?.({
            mode: nextMode,
            serialNumber: nextSerial,
          });
          onClose();
        },
      },
    );
  };

  const isFetchingSetting = isListLoading || (!!resolvedId && isDetailLoading && !setting);
  const prefixError = form.formState.errors.prefix?.message;
  const nextError = form.formState.errors.nextNumber?.message;

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val && !isPending) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="w-[calc(100%-1.5rem)] max-w-[540px] max-h-[90dvh] overflow-y-auto rounded-[16px] border-0 bg-[#EFEFEF] p-0 font-poppins"
      >
        <DialogHeader className="border-b border-[#D5D5D5] px-5 pt-5 pb-3 pr-12 text-left sm:px-6">
          <DialogTitle className="text-[15px] font-semibold text-black sm:text-[16px]">
            {title}
          </DialogTitle>
          <DialogDescription className="text-[12px] leading-relaxed text-[#6B6B6B] sm:text-[13px]">
            {description}
          </DialogDescription>
        </DialogHeader>

        {isFetchingSetting ? (
          <div className="space-y-4 px-5 py-5 sm:px-6" aria-busy="true">
            <div className="h-5 w-64 animate-pulse rounded bg-[#D9D9D9]" />
            <div className="h-9 w-full animate-pulse rounded-md bg-[#D9D9D9]" />
            <div className="h-9 w-full animate-pulse rounded-md bg-[#D9D9D9]" />
          </div>
        ) : !resolvedId ? (
          <div className="px-5 py-6 text-center text-[13px] text-[#848484] sm:px-6">
            No number setting configuration found for this company.
          </div>
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleSubmit)}
              className="flex flex-col gap-4 px-5 py-5 sm:px-6"
              noValidate
            >
              {/* Auto radio */}
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="radio"
                  name={radioName}
                  className="size-4 accent-primary"
                  checked={localAuto}
                  onChange={() => handleModeChange(true)}
                />
                <span className="text-[13px] font-medium text-black sm:text-[14px]">
                  {autoLabel}
                </span>
              </label>

              {/* Prefix + Next Number */}
              <div className="space-y-3 pl-6">
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                  <label
                    htmlFor="number-setting-prefix"
                    className="shrink-0 text-[12px] font-medium text-[#4D4D4D] sm:w-28 sm:text-[13px]"
                  >
                    Prefix
                  </label>
                  <div className="flex-1">
                    <Input
                      id="number-setting-prefix"
                      type="text"
                      disabled={isPending}
                      placeholder={prefixPlaceholder}
                      {...form.register("prefix")}
                      className="h-9 border-[#D5D5D5] bg-white text-[13px] focus-visible:border-primary"
                    />
                    {prefixError && (
                      <p className="mt-1 text-[11px] text-red-500">
                        {prefixError}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                  <label
                    htmlFor="number-setting-next"
                    className="shrink-0 text-[12px] font-medium text-[#4D4D4D] sm:w-28 sm:text-[13px]"
                  >
                    Next Number
                  </label>
                  <div className="flex-1">
                    <Input
                      id="number-setting-next"
                      type="text"
                      inputMode="numeric"
                      disabled={isPending}
                      placeholder="0001"
                      {...form.register("nextNumber")}
                      className="h-9 border-[#D5D5D5] bg-white text-[13px] focus-visible:border-primary"
                    />
                    {nextError && (
                      <p className="mt-1 text-[11px] text-red-500">
                        {nextError}
                      </p>
                    )}
                  </div>
                </div>

                {localAuto && (
                  <p className="text-[11px] text-[#6B6B6B]">
                    Preview:{" "}
                    <span className="font-semibold text-black">
                      {`${watchPrefix}${watchNext || "0001"}`}
                    </span>
                  </p>
                )}
              </div>

              {/* Manual radio */}
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="radio"
                  name={radioName}
                  className="size-4 accent-primary"
                  checked={!localAuto}
                  onChange={() => handleModeChange(false)}
                />
                <span className="text-[13px] font-medium text-black sm:text-[14px]">
                  Enter number manually
                </span>
              </label>

              {/* Footer */}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#D5D5D5] pt-4 sm:flex sm:justify-end">
                <Button
                  type="button"
                  variant="cancel"
                  className="w-full sm:w-auto"
                  disabled={isPending}
                  onClick={onClose}
                >
                  Cancel
                </Button>
                <LoadingButton
                  type="submit"
                  variant="save"
                  className="w-full sm:w-auto"
                  loading={isPending}
                >
                  Save
                </LoadingButton>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
