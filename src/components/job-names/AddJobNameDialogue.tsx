"use client";

import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Form } from "@/src/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { CreatedOption } from "@/src/api/customer/hooks/create.hook";
import { ListJobNamesByIdApi } from "@/src/api/job-names/api/getById";
import { useAddJobNames } from "@/src/api/job-names/hooks/create.hook";
import { useEditJobNames } from "@/src/api/job-names/hooks/update.hook";
import { AddJobNamesPayload } from "@/src/interfaces/job-names/create.type";
import { JobNames } from "@/src/interfaces/job-names/getAll.type";

import FormInput from "../form/FormInput";
import { LoadingButton } from "../ui/LoadinButton";

const formSchema = z.object({
  code: z
    .string()
    .trim()
    .max(50, "Code must be at most 50 characters")
    .optional(),
  name: z
    .string()
    .trim()
    .min(1, "Job name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  amount: z
    .union([z.number(), z.literal("")])
    .optional()
    .superRefine((v, ctx) => {
      if (v === "" || v === undefined) return;
      if (Number.isNaN(v) || v < 0) {
        ctx.addIssue({
          code: "custom",
          message: "Enter a valid non-negative amount",
        });
      }
    }),
});

export type JobNameFormData = z.infer<typeof formSchema>;

const EMPTY: JobNameFormData = { code: "", name: "", amount: "" };

const toFormValues = (source: Partial<JobNames>): JobNameFormData => {
  const rawAmount = source.amount;
  const parsedAmount =
    typeof rawAmount === "number" && Number.isFinite(rawAmount)
      ? rawAmount
      : typeof rawAmount === "string" &&
          rawAmount !== "" &&
          Number.isFinite(Number(rawAmount))
        ? Number(rawAmount)
        : "";
  return {
    code: source.code ?? "",
    name: source.name ?? "",
    amount: parsedAmount,
  };
};

interface AddJobNameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEdit?: boolean;
  jobNameId?: string;
  jobName?: JobNames | null;
  onCreated?: (jobName: CreatedOption) => void;
}

export function AddJobNameDialog({
  open,
  onOpenChange,
  isEdit = false,
  jobNameId,
  jobName,
  onCreated,
}: AddJobNameDialogProps) {
  const form = useForm<JobNameFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const { data: jobNameData, isFetching } = useQuery({
    queryKey: ["jobnameById", jobNameId],
    queryFn: () => ListJobNamesByIdApi(String(jobNameId)),
    enabled: open && isEdit && !!jobNameId,
  });

  const { mutate: AddJobName, isPending } = useAddJobNames({
    form,
    onOpenChange,
    onCreated,
  });
  const { mutate: EditJobName, isPending: EditPending } = useEditJobNames({
    form,
    onOpenChange,
  });

  const saving = isEdit ? EditPending : isPending;

  const handleSubmit = (data: JobNameFormData) => {
    const code = (data.code ?? "").trim();
    const hasAmount =
      data.amount !== "" &&
      data.amount !== undefined &&
      !Number.isNaN(Number(data.amount));
    const payload: AddJobNamesPayload = {
      name: data.name.trim(),
      ...(code ? { code } : {}),
      ...(hasAmount ? { amount: Number(data.amount) } : {}),
    };

    if (isEdit) {
      EditJobName({ id: String(jobNameId), value: payload });
    } else {
      AddJobName(payload);
    }
  };

  function onclose(value: boolean) {
    if (!value && saving) return; // don't close mid-save
    onOpenChange(value);
    if (!value) form.reset(EMPTY);
  }

  // Edit: fill instantly from the list item, then refresh from the API
  useEffect(() => {
    if (!(open && isEdit)) return;
    const fetched = (jobNameData as { data?: JobNames } | undefined)?.data ?? jobNameData;
    const source = fetched && "_id" in fetched && fetched._id ? fetched : jobName;
    if (source?._id) form.reset(toFormValues(source));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit, jobNameData, jobName]);

  // Add: always start empty
  useEffect(() => {
    if (open && !isEdit) form.reset(EMPTY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit]);

  const waitingForData = isEdit && !jobName && isFetching && !jobNameData;

  return (
    <Dialog open={open} onOpenChange={onclose}>
      <DialogContent
        aria-describedby={undefined}
        className="
          max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-[calc(100%-1.5rem)]
          gap-0 overflow-y-auto overscroll-contain rounded-[16px] border-0 bg-[#EFEFEF] p-4 font-poppins
          sm:w-[calc(100%-3rem)] sm:max-w-[472px] sm:rounded-[20px] sm:p-6
        "
      >
        <DialogHeader className="border-b border-[#D5D5D5] pb-3 text-left">
          <DialogTitle className="text-[14px] font-semibold text-black sm:text-[16px]">
            {isEdit ? "Edit Job Name" : "Add New Job Name"}
          </DialogTitle>
        </DialogHeader>

        {waitingForData ? (
          <div className="mt-4 flex flex-col gap-4" aria-busy="true">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-[10px]">
                <div className="h-3 w-28 animate-pulse rounded bg-[#D9D9D9]" />
                <div className="h-9 w-full animate-pulse rounded-md bg-[#D9D9D9]" />
              </div>
            ))}
          </div>
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleSubmit)}
              className="mt-4 flex flex-col gap-4"
              noValidate
            >
              <FormInput
                type="text"
                label="Code"
                name="code"
                placeholder="Enter code"
                optional
                value={form.watch("code")}
              />

              <FormInput
                type="text"
                label="Job Name"
                name="name"
                placeholder="Enter job name"
                value={form.watch("name")}
                required
              />

              <FormInput
                type="number"
                label="Amount"
                name="amount"
                placeholder="0.00"
                min={0}
                optional
                value={form.watch("amount")}
              />

              <DialogFooter className="mt-2">
                <div className="flex w-full flex-col-reverse gap-3 sm:w-auto sm:flex-row sm:justify-end sm:gap-2">
                  <Button
                    type="button"
                    variant="cancel"
                    className="w-full sm:w-auto"
                    disabled={saving}
                    onClick={() => onclose(false)}
                  >
                    Cancel
                  </Button>
                  <LoadingButton
                    type="submit"
                    variant="save"
                    className="w-full sm:w-auto"
                    loading={saving}
                  >
                    {isEdit ? "Update Job Name" : "Save Job Name"}
                  </LoadingButton>
                </div>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}