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
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ListCustomerApi } from "@/src/api/customer/api/getAll";
import { ListJobFormByIdApi } from "@/src/api/job-form/api/getById";
import { useAddJobForm } from "@/src/api/job-form/hooks/create.hook";
import { useEditJobForm } from "@/src/api/job-form/hooks/update.hook";
import { ListJobNamesApi } from "@/src/api/job-names/api/getAll";
import { ListLocationApi } from "@/src/api/location/api/getAll";

import { AddJobFormPayload } from "@/src/interfaces/job-form/create.type";
import { JobForm } from "@/src/interfaces/job-form/getAll.type";

import FormCombobox from "../form/FormCombobox";

import FormInput from "../form/FormInput";
import FormMultiSelectInput from "../form/FormMultiSelectInput";
import { LoadingButton } from "../ui/LoadinButton";
import FormImageUpload from "./FormImageUpload";

const OPTIONS_LIMIT = 100;
const MAX_IMAGES = 5;
const MAX_IMAGE_MB = 5;

const formSchema = z.object({
  date: z.string().min(1, "Date is required"),
  jobCode: z
    .string()
    .trim()
    .min(1, "Job code is required")
    .max(50, "Job code must be at most 50 characters"),
  jobNameIds: z.array(z.string()).min(1, "Select at least one job name"),
  lpoNumber: z
    .string()
    .trim()
    .min(1, "LPO number is required")
    .max(50, "LPO number must be at most 50 characters"),
  customerId: z.string().min(1, "Customer is required"),
  bookSerialNo: z
    .string()
    .trim()
    .min(1, "Book serial number is required")
    .max(50, "Book serial number must be at most 50 characters"),
  // FormInput type="number" stores a number ("" when empty)
  amount: z.union([z.number(), z.literal("")]).superRefine((v, ctx) => {
    if (v === "") {
      ctx.addIssue({ code: "custom", message: "Amount is required" });
      return;
    }
    if (Number.isNaN(v) || v <= 0) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a valid amount greater than 0",
      });
    }
  }),
  winNumber: z
    .string()
    .trim()
    .min(1, "Win number is required")
    .max(50, "Win number must be at most 50 characters"),
  locationId: z.string().min(1, "Location is required"),
  // uploaded image urls (see FormImageUpload)
  hardCopyImageUrls: z
    .array(z.string())
    .min(1, "Upload at least one hard copy image")
    .max(MAX_IMAGES, `You can add up to ${MAX_IMAGES} images`),
  // the only optional field
  remark: z
    .string()
    .max(250, "Remark must be at most 250 characters")
    .optional(),
});

export type JobFormData = z.infer<typeof formSchema>;

// Local date as YYYY-MM-DD (toISOString would give the UTC date)
const todayStr = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

const EMPTY_VALUES: JobFormData = {
  date: "",
  jobCode: "",
  jobNameIds: [],
  lpoNumber: "",
  customerId: "",
  bookSerialNo: "",
  amount: "",
  winNumber: "",
  locationId: "",
  hardCopyImageUrls: [],
  remark: "",
};

const getEmpty = (): JobFormData => ({
  ...EMPTY_VALUES,
  date: todayStr(),
});

// Turn a saved job into form values
const toFormValues = (j: JobForm): JobFormData => ({
  date: j.date ? String(j.date).slice(0, 10) : todayStr(),
  jobCode: j.jobCode ?? "",
  jobNameIds: (j.jobNameIds ?? []).map((x) => x._id),
  lpoNumber: j.lpoNumber ?? "",
  customerId: j.customerId?._id ?? "",
  bookSerialNo: j.bookSerialNo ?? "",
  amount: typeof j.amount === "number" ? j.amount : "",
  winNumber: j.winNumber ?? "",
  locationId: j.locationId?._id ?? "",
  hardCopyImageUrls: j.hardCopyImageUrls ?? [],
  remark: j.remark ?? "",
});

// Unwrap either `{ data: JobForm }` or a direct `JobForm` response
const unwrapJobForm = (res: unknown): JobForm | undefined => {
  if (!res || typeof res !== "object") return undefined;
  const candidate =
    "data" in res && res.data && typeof res.data === "object" ? res.data : res;
  return "_id" in candidate && typeof candidate._id === "string"
    ? (candidate as JobForm)
    : undefined;
};

// id -> name pairs from a saved job (labels for the selected values in edit mode)
const sourceLabels = (j: JobForm): [string, string][] => {
  const out: [string, string][] = [];
  if (j.customerId?._id) {
    out.push([j.customerId._id, j.customerId.name || j.customerNameSnapshot]);
  }
  if (j.locationId?._id) {
    out.push([j.locationId._id, j.locationId.name || j.locationNameSnapshot]);
  }
  (j.jobNameIds ?? []).forEach((x) => out.push([x._id, x.name]));
  return out;
};

function useDebounce<T>(value: T, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

interface AddJobFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEdit?: boolean;
  jobFormId?: string;
  /** Optional: the job from the list, so the form fills instantly */
  jobForm?: JobForm | null;
}

export function AddJobFormDialog({
  open,
  onOpenChange,
  isEdit = false,
  jobFormId,
  jobForm,
}: AddJobFormDialogProps) {
  const form = useForm<JobFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY_VALUES,
  });

  const [imageUploading, setImageUploading] = useState(false);

  // ── Dropdown search state ──
  const [customerSearch, setCustomerSearch] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  const [jobNameSearch, setJobNameSearch] = useState("");
  const debCustomer = useDebounce(customerSearch);
  const debLocation = useDebounce(locationSearch);
  const debJobName = useDebounce(jobNameSearch);

  // ── Dropdown options ──
  const { data: customersRes } = useQuery({
    queryKey: ["customerList", debCustomer],
    queryFn: () =>
      ListCustomerApi({ page: 1, limit: 100, search: debCustomer }),
    enabled: open,
    placeholderData: keepPreviousData,
  });
  const { data: locationsRes } = useQuery({
    queryKey: ["locationList", debLocation],
    queryFn: () =>
      ListLocationApi({ page: 1, limit: 100, search: debLocation }),
    enabled: open,
    placeholderData: keepPreviousData,
  });
  const { data: jobNamesRes } = useQuery({
    queryKey: ["jobnameList", debJobName],
    queryFn: () =>
      ListJobNamesApi({ page: 1, limit: 100, search: debJobName }),
    enabled: open,
    placeholderData: keepPreviousData,
  });

  const customerOptions = useMemo(
    () =>
      (customersRes?.data ?? []).map((c) => ({ label: c.name, value: c._id })),
    [customersRes],
  );
  const locationOptions = useMemo(
    () =>
      (locationsRes?.data ?? []).map((l) => ({ label: l.name, value: l._id })),
    [locationsRes],
  );
  const jobNameOptions = useMemo(
    () =>
      (jobNamesRes?.data ?? []).map((j) => ({ label: j.name, value: j._id })),
    [jobNamesRes],
  );

  // ── Edit data ──
  const { data: jobFormData, isFetching } = useQuery({
    queryKey: ["jobformById", jobFormId],
    queryFn: () => ListJobFormByIdApi(String(jobFormId)),
    enabled: open && isEdit && !!jobFormId,
    refetchOnWindowFocus: false,
  });

  const fetchedJobForm = useMemo(
    () => unwrapJobForm(jobFormData),
    [jobFormData],
  );

  // The saved job (API result wins over the list item)
  const editSource = useMemo<JobForm | null>(() => {
    if (!isEdit) return null;
    return fetchedJobForm ?? jobForm ?? null;
  }, [isEdit, fetchedJobForm, jobForm]);

 
  const [labels, setLabels] = useState<Record<string, string>>({});
  const addLabels = useCallback((entries: [string, string][]) => {
    setLabels((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const [id, name] of entries) {
        if (id && name && next[id] !== name) {
          next[id] = name;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  useEffect(() => {
    addLabels(
      [...customerOptions, ...locationOptions, ...jobNameOptions].map(
        (o) => [o.value, o.label] as [string, string],
      ),
    );
  }, [customerOptions, locationOptions, jobNameOptions, addLabels]);

  const sourceNames = useMemo(() => {
    const map: Record<string, string> = {};
    if (editSource) {
      sourceLabels(editSource).forEach(([id, name]) => {
        if (id && name) map[id] = name;
      });
    }
    return map;
  }, [editSource]);

  const resolveLabel = (
    id: string,
    opts: { label: string; value: string }[],
  ) =>
    id
      ? (opts.find((o) => o.value === id)?.label ??
        sourceNames[id] ??
        labels[id] ??
        "")
      : "";

  
  const jobNameIds = form.watch("jobNameIds") ?? [];


 
  const jobNameLabels = jobNameIds.map((id) =>
    resolveLabel(id, jobNameOptions),
  );

    const selectedCustomer = jobFormData?.customerId;
  const customerLabel =
    isEdit && selectedCustomer
      ? ` ${selectedCustomer.name}`
      : undefined;

       const selectedLocation = jobFormData?.locationId;
  const locationLabel =
    isEdit && selectedLocation
      ? ` ${selectedLocation.name}`
      : undefined;

      
  const { mutate: AddJobForm, isPending } = useAddJobForm({
    form,
    onOpenChange,
  });
  const { mutate: EditJobForm, isPending: EditPending } = useEditJobForm({
    form,
    onOpenChange,
  });

  const saving = isEdit ? EditPending : isPending;

  const handleSubmit = (data: JobFormData) => {
    const payload: AddJobFormPayload = {
      date: data.date,
      jobCode: data.jobCode.trim(),
      jobNameIds: data.jobNameIds,
      lpoNumber: data.lpoNumber.trim(),
      customerId: data.customerId,
      bookSerialNo: data.bookSerialNo.trim(),
      amount: Number(data.amount),
      winNumber: data.winNumber.trim(),
      locationId: data.locationId,
      hardCopyImageUrls: data.hardCopyImageUrls,
      remark: (data.remark ?? "").trim(),
    };

    if (isEdit) {
      EditJobForm({ id: String(jobFormId), value: payload });
    } else {
      AddJobForm(payload);
    }
  };

  function onclose(value: boolean) {
    if (!value && saving) return; // don't close mid-save
    onOpenChange(value);
    if (!value) {
      form.reset(getEmpty());
      setImageUploading(false);
      setCustomerSearch("");
      setLocationSearch("");
      setJobNameSearch("");
    }
  }

  // Edit: fill instantly from the list item, then once from the API result.
  // (Never again after that, so user changes / new photos are not overwritten.)
  const hydrated = useRef<"" | "list" | "api">("");
  useEffect(() => {
    if (!open) hydrated.current = "";
  }, [open]);

  useEffect(() => {
    if (!(open && isEdit)) return;

    if (fetchedJobForm) {
      if (hydrated.current !== "api") {
        form.reset(toFormValues(fetchedJobForm));
        hydrated.current = "api";
      }
    } else if (jobForm?._id && hydrated.current === "") {
      form.reset(toFormValues(jobForm));
      hydrated.current = "list";
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit, fetchedJobForm, jobForm]);

  // Add: always start empty
  useEffect(() => {
    if (open && !isEdit) form.reset(getEmpty());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit]);

  const waitingForData = isEdit && !jobForm && isFetching && !jobFormData;

  return (
    <Dialog open={open} onOpenChange={onclose}>
      <DialogContent
        aria-describedby={undefined}
        className="
          max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-[calc(100%-1.5rem)]
          gap-0 overflow-y-auto overscroll-contain rounded-[16px] border-0 bg-[#EFEFEF] p-4 font-poppins
          sm:w-[calc(100%-3rem)] sm:max-w-[520px] sm:rounded-[20px] sm:p-6
        "
      >
        <DialogHeader className="border-b border-[#D5D5D5] pb-3 text-left">
          <DialogTitle className="text-[14px] font-semibold text-black sm:text-[16px]">
            {isEdit ? "Edit Job" : "Add New Job"}
          </DialogTitle>
        </DialogHeader>

        {waitingForData ? (
          <div className="mt-4 flex flex-col gap-4" aria-busy="true">
            {[1, 2, 3, 4, 5, 6].map((i) => (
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
              {/* One field per row on every screen size */}
              <FormInput
                type="date"
                label="Date"
                name="date"
                placeholder="Select date"
                value={form.watch("date")}
                required
              />

              <FormInput
                type="text"
                label="Job Code"
                name="jobCode"
                placeholder="Enter job code"
                value={form.watch("jobCode")}
                required
              />

              <FormCombobox
                name="customerId"
                label="Customer Name"
                placeholder="Select Or Search"
                options={customerOptions}
                value={form.watch("customerId") ?? ""}
                onChange={(v) =>
                  form.setValue("customerId", v, { shouldValidate: true })
                }
                setSearch={setCustomerSearch}
                required
                valueLabel={customerLabel || undefined}
              />

              <FormCombobox
                name="locationId"
                label="Location"
                placeholder="Select Or Search"
                options={locationOptions}
                value={form.watch("locationId") ?? ""}
                onChange={(v) =>
                  form.setValue("locationId", v, { shouldValidate: true })
                }
                setSearch={setLocationSearch}
                required
                valueLabel={locationLabel || undefined}
              />

              <FormMultiSelectInput
                name="jobNameIds"
                label="Job Names"
                placeholder="Select Multiple Job Names"
                options={jobNameOptions}
                value={form.watch("jobNameIds") ?? []}
                onChange={(vals) =>
                  form.setValue("jobNameIds", vals, { shouldValidate: true })
                }
                searchPlaceholder="Search job name..."
                setSearch={setJobNameSearch}
                showCheckbox={true}
                showSelectAll={true}
                valueLabels={jobNameLabels}
                required
              />

              <FormInput
                type="text"
                label="LPO Number"
                name="lpoNumber"
                placeholder="Enter LPO number"
                value={form.watch("lpoNumber")}
                required
              />

              <FormInput
                type="text"
                label="Book Serial No"
                name="bookSerialNo"
                placeholder="Enter book serial number"
                value={form.watch("bookSerialNo")}
                required
              />

              <FormInput
                type="text"
                label="Win Number"
                name="winNumber"
                placeholder="Enter win number"
                value={form.watch("winNumber")}
                required
              />

              <FormInput
                type="number"
                label="Amount"
                name="amount"
                placeholder="0.00"
                value={form.watch("amount")}
                required
              />

              <FormImageUpload
                name="hardCopyImageUrls"
                label="Hard Copy Images"
                required
                maxFiles={MAX_IMAGES}
                maxSizeMB={MAX_IMAGE_MB}
                onUploadingChange={setImageUploading}
              />

              <FormInput
                type="text"
                label="Remark"
                name="remark"
                placeholder="Add a note"
                optional
                value={form.watch("remark")}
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
                    disabled={imageUploading}
                  >
                    {isEdit ? "Update Job" : "Save Job"}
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