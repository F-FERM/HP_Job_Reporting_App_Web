"use client";

import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Form } from "@/src/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus, Settings, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { ListCustomerApi } from "@/src/api/customer/api/getAll";
import { ListJobFormByIdApi } from "@/src/api/job-form/api/getById";
import { useAddJobForm } from "@/src/api/job-form/hooks/create.hook";
import { useEditJobForm } from "@/src/api/job-form/hooks/update.hook";
import { ListJobNamesApi } from "@/src/api/job-names/api/getAll";
import { ListLocationApi } from "@/src/api/location/api/getAll";
import { ListNumberSettingsApi } from "@/src/api/number-settings/api/getAll";

import { AddJobFormPayload } from "@/src/interfaces/job-form/create.type";
import { JobForm } from "@/src/interfaces/job-form/getAll.type";

import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import { cn } from "@/src/lib/utils";
import {
  calcItem,
  DEFAULT_VAT,
  formatAmount,
  itemName,
  sumFigures,
} from "@/src/utility/JobForm";
import { AddCustomerDialog } from "../customer/AddCustomerDialogue";
import FormCombobox from "../form/FormCombobox";
import FormInput from "../form/FormInput";
import { AddJobNameDialog } from "../job-names/AddJobNameDialogue";
import { AddLocationDialog } from "../location/AddLocationDialogue";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import { Input } from "../ui/input";
import { LoadingButton } from "../ui/LoadinButton";
import FormImageUpload from "./FormImageUpload";
import NumberSettingModal from "./NumberSettingModal";

const OPTIONS_LIMIT = 100;
const MAX_IMAGES = 5;
const MAX_IMAGE_MB = 5;
const MAX_ITEMS = 20;

// ── Schema ──
const text = (label: string, max = 50) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

// FormInput type="number" stores a number ("" when empty)
const num = (requiredMsg: string, check: (n: number) => string | null) =>
  z.union([z.number(), z.literal("")]).superRefine((v, ctx) => {
    if (v === "") {
      ctx.addIssue({ code: "custom", message: requiredMsg });
      return;
    }
    const msg = Number.isNaN(v) ? "Enter a valid number" : check(v);
    if (msg) ctx.addIssue({ code: "custom", message: msg });
  });

const itemSchema = z.object({
  jobCode: text("Job code"),
  jobNameId: z.string().min(1, "Job name is required"),
  lpoNumber: text("LPO number"),
  remark: z
    .string()
    .max(250, "Remark must be at most 250 characters")
    .optional(),
  amount: num("Amount is required", (n) =>
    n > 0 ? null : "Enter an amount greater than 0",
  ),
  isVatApplicable: z.boolean(),
  vatPercentage: z.number().min(0).max(100),
});

const formSchema = z.object({
  date: z.string().min(1, "Date is required"),
  locationId: z.string().min(1, "Location is required"),
  customerId: z.string().min(1, "Customer is required"),
  bookSerialNo: text("Book serial number"),
  items: z
    .array(itemSchema)
    .min(1, "Add at least one item")
    .max(MAX_ITEMS, `You can add up to ${MAX_ITEMS} items`),
  hardCopyImageUrls: z
    .array(z.string())
    .min(1, "Upload at least one hard copy image")
    .max(MAX_IMAGES, `You can add up to ${MAX_IMAGES} images`),
});

export type JobFormData = z.infer<typeof formSchema>;
export type JobItemData = JobFormData["items"][number];

// Local date as YYYY-MM-DD. Only call from effects / handlers,
// never during render (Next.js blocks `new Date()` during prerender).
const todayStr = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

const newItem = (): JobItemData => ({
  jobCode: "",
  jobNameId: "",
  lpoNumber: "",
  remark: "",
  amount: "",
  isVatApplicable: true,
  vatPercentage: DEFAULT_VAT,
});

// Render-safe defaults (date and initial item are filled in when the dialog opens
// so useFieldArray never calls crypto.randomUUID() during prerender)
const INITIAL_VALUES: JobFormData = {
  date: "",
  locationId: "",
  customerId: "",
  bookSerialNo: "",
  items: [],
  hardCopyImageUrls: [],
};

const getEmpty = (): JobFormData => ({
  ...INITIAL_VALUES,
  date: todayStr(),
  items: [newItem()],
  hardCopyImageUrls: [],
});

// Saved job -> form values (called from an effect)
const toFormValues = (j: JobForm): JobFormData => ({
  date: j.date ? String(j.date).slice(0, 10) : todayStr(),
  locationId: j.locationId?._id ?? "",
  customerId: j.customerId?._id ?? "",
  bookSerialNo: j.bookSerialNo ?? "",
  items: j.items?.length
    ? j.items.map((it) => {
        const isVat =
          it.isVatApplicable === false || it.vatPercentage === 0
            ? false
            : true;
        const vatPct = isVat
          ? typeof it.vatPercentage === "number" && it.vatPercentage > 0
            ? it.vatPercentage
            : DEFAULT_VAT
          : 0;
        return {
          jobCode: it.jobCode ?? "",
          jobNameId: it.jobNameId?._id ?? "",
          lpoNumber: it.lpoNumber ?? "",
          remark: it.remark ?? "",
          amount: typeof it.amount === "number" ? it.amount : "",
          isVatApplicable: isVat,
          vatPercentage: vatPct,
        };
      })
    : [newItem()],
  hardCopyImageUrls: j.hardCopyImageUrls ?? [],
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

// id -> name pairs from a saved job (labels for selected values in edit mode)
const sourceLabels = (j: JobForm): [string, string][] => {
  const out: [string, string][] = [];
  if (j.customerId?._id) {
    out.push([j.customerId._id, j.customerId.name || j.customerNameSnapshot]);
  }
  if (j.locationId?._id) {
    out.push([j.locationId._id, j.locationId.name || j.locationNameSnapshot]);
  }
  (j.items ?? []).forEach((it) => {
    if (it.jobNameId?._id) out.push([it.jobNameId._id, itemName(it)]);
  });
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

const COLS =
  "lg:grid-cols-[24px_minmax(110px,1fr)_minmax(240px,1.6fr)_minmax(110px,1fr)_minmax(130px,1.1fr)_minmax(95px,0.8fr)_minmax(112px,0.85fr)_minmax(105px,0.9fr)_36px]";
const TABLE_MIN_W = "lg:min-w-[1100px]";
const GRID_GAP = "gap-3 lg:gap-x-3 lg:gap-y-0";
// On mobile/tablet (< lg) items stack as cards with visible labels;
// on lg+ they align as table rows with sr-only labels.
const HIDE_ROW_LABELS = "lg:[&_label]:sr-only";

// Grid children default to min-width:auto, which lets a long value or a
// native date input push the row wider than the screen. min-w-0 stops that.
const FIELD_GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0";

const HEADERS: { label: string; required?: boolean }[] = [
  { label: "#" },
  { label: "Job Code", required: true },
  { label: "Job Name", required: true },
  { label: "LPO Number", required: true },
  { label: "Note" },
  { label: "Amount", required: true },
  { label: "VAT", required: true },
  { label: "Total" },
  { label: "" },
];

const VAT_OPTIONS = [
  { label: "5%", value: "5" },
  { label: "Non VAT", value: "0" },
];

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
    defaultValues: INITIAL_VALUES,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const [imageUploading, setImageUploading] = useState(false);

  // ── Quick-create permissions & nested dialog state ──
  const { canCreate: canCreateLocation } = usePermissions(MODULES.LOCATION);
  const { canCreate: canCreateCustomer } = usePermissions(MODULES.CUSTOMER);
  const { canCreate: canCreateJobName } = usePermissions(MODULES.JOB_NAME);

  const [addLocationOpen, setAddLocationOpen] = useState(false);
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);
  const [addJobNameRowIndex, setAddJobNameRowIndex] = useState<number | null>(
    null,
  );
  const [numberSettingOpen, setNumberSettingOpen] = useState(false);

  // ── Number settings (auto / manual serial number) ──
  const { data: numberSettingsRes } = useQuery({
    queryKey: ["numberSettings"],
    queryFn: ListNumberSettingsApi,
    enabled: open,
    retry: false,
  });
  const numberSetting = numberSettingsRes?.data?.[0];
  const isAutoSerial = !isEdit && numberSetting?.mode === "Auto";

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
      ListCustomerApi({ page: 1, limit: OPTIONS_LIMIT, search: debCustomer }),
    enabled: open,
    placeholderData: keepPreviousData,
  });
  const { data: locationsRes } = useQuery({
    queryKey: ["locationList", debLocation],
    queryFn: () =>
      ListLocationApi({ page: 1, limit: OPTIONS_LIMIT, search: debLocation }),
    enabled: open,
    placeholderData: keepPreviousData,
  });
  const { data: jobNamesRes } = useQuery({
    queryKey: ["jobnameList", debJobName],
    queryFn: () =>
      ListJobNamesApi({ page: 1, limit: OPTIONS_LIMIT, search: debJobName }),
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

  const editSource = useMemo<JobForm | null>(() => {
    if (!isEdit) return null;
    return fetchedJobForm ?? jobForm ?? null;
  }, [isEdit, fetchedJobForm, jobForm]);

  // ── Labels for selected ids (kept even when a search hides the option) ──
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
    id: string | undefined,
    opts: { label: string; value: string }[],
  ) =>
    id
      ? (opts.find((o) => o.value === id)?.label ??
        sourceNames[id] ??
        labels[id] ??
        "")
      : "";

  // ── Live totals ──
  const watchedItems = useWatch({ control: form.control, name: "items" }) ?? [];
  const rowFigures = watchedItems.map((it) =>
    calcItem(
      it?.amount,
      it?.isVatApplicable === false ? 0 : it?.vatPercentage,
    ),
  );
  const totals = sumFigures(rowFigures);

  // ── Add Item → scroll the dialog body (only) to the new row ──
  const bodyScrollRef = useRef<HTMLDivElement>(null);
  const rowsScrollRef = useRef<HTMLDivElement>(null);
  const scrollToNew = useRef(false);

  const addItem = () => {
    if (fields.length >= MAX_ITEMS) return;
    scrollToNew.current = true;
    append(newItem(), { shouldFocus: false });
  };

  useEffect(() => {
    if (!scrollToNew.current) return;
    scrollToNew.current = false;
    const last = fields[fields.length - 1];
    if (!last) return;

    rowsScrollRef.current?.scrollTo({ left: 0, behavior: "smooth" });

    // scrollIntoView() also scrolls the page behind the dialog on mobile,
    // which makes the whole dialog jump. Scroll only our own container.
    const container = bodyScrollRef.current;
    const row = document.getElementById(`job-item-${last.id}`);
    if (!container || !row) return;
    const c = container.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    if (r.bottom > c.bottom) {
      container.scrollTo({
        top: container.scrollTop + (r.bottom - c.bottom) + 12,
        behavior: "smooth",
      });
    } else if (r.top < c.top) {
      container.scrollTo({
        top: container.scrollTop - (c.top - r.top) - 12,
        behavior: "smooth",
      });
    }
  }, [fields]);

  // ── Save ──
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
      locationId: data.locationId,
      customerId: data.customerId,
      bookSerialNo: data.bookSerialNo.trim(),
      items: data.items.map((it) => {
        const isVatApplicable =
          it.isVatApplicable && Number(it.vatPercentage) > 0;
        return {
          jobCode: it.jobCode.trim(),
          jobNameId: it.jobNameId,
          lpoNumber: it.lpoNumber.trim(),
          remark: (it.remark ?? "").trim(),
          amount: Number(it.amount),
          isVatApplicable,
          vatPercentage: isVatApplicable ? Number(it.vatPercentage) : 0,
        };
      }),
      hardCopyImageUrls: data.hardCopyImageUrls,
    };

    if (isEdit) {
      EditJobForm({ id: String(jobFormId), value: payload });
    } else {
      AddJobForm(payload);
    }
  };

  function onclose(value: boolean) {
    if (!value && saving) return; // don't close mid-save
    if (
      !value &&
      (addLocationOpen ||
        addCustomerOpen ||
        addJobNameRowIndex !== null ||
        numberSettingOpen)
    ) {
      return;
    }
    onOpenChange(value);
    if (!value) {
      form.reset(INITIAL_VALUES);
      setImageUploading(false);
      setCustomerSearch("");
      setLocationSearch("");
      setJobNameSearch("");
      setAddLocationOpen(false);
      setAddCustomerOpen(false);
      setAddJobNameRowIndex(null);
      setNumberSettingOpen(false);
    }
  }

  // Edit: fill instantly from the list item, then once from the API result.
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

  // Add: start empty with today's date (effect => prerender-safe)
  useEffect(() => {
    if (!(open && !isEdit)) return;
    const autoSerial =
      numberSetting?.mode === "Auto"
        ? `${numberSetting.prefix ?? ""}${
            numberSetting.nextNumberRaw ?? numberSetting.nextNumber ?? ""
          }`
        : "";
    form.reset({
      ...getEmpty(),
      bookSerialNo: autoSerial,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit]);

  // Fill bookSerialNo once /number-settings resolves (or updates) in Auto mode
  useEffect(() => {
    if (!open || isEdit || !numberSetting) return;
    if (numberSetting.mode === "Auto") {
      const serial = `${numberSetting.prefix ?? ""}${
        numberSetting.nextNumberRaw ?? numberSetting.nextNumber ?? ""
      }`;
      form.setValue("bookSerialNo", serial);
    }
  }, [open, isEdit, numberSetting, form]);

  const waitingForData = isEdit && !jobForm && isFetching && !jobFormData;

  const itemsError =
    form.formState.errors.items?.root?.message ??
    form.formState.errors.items?.message;

  const labelCls = "text-[12px] font-medium text-black sm:text-[14px]";

  return (
    <>
      <Dialog open={open} onOpenChange={onclose}>
        <DialogContent
          aria-describedby={undefined}
          className={cn(
            "flex flex-col gap-0 overflow-hidden border-0 bg-[#EFEFEF] p-0 font-poppins",
            // Phones: pin all four edges instead of centring with translate,
            // so the dialog stays still when the keyboard opens/closes or
            // the browser toolbar shows/hides.
            "max-sm:inset-2 max-sm:top-2 max-sm:right-2 max-sm:bottom-2 max-sm:left-2",
            "max-sm:h-auto max-sm:max-h-none max-sm:w-auto max-sm:max-w-none",
            "max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-[16px]",
            // sm and up: centred dialog as before
            "sm:max-h-[90dvh] sm:w-[calc(100%-3rem)] sm:max-w-[640px] sm:rounded-[20px]",
            "md:max-w-[760px] lg:max-w-[980px] xl:max-w-[1180px]",
          )}
        >
          <DialogHeader className="shrink-0 border-b border-[#D5D5D5] px-4 pb-3 pt-4 pr-12 text-left sm:px-6 sm:pt-5">
            <DialogTitle className="text-[14px] font-semibold text-black sm:text-[16px]">
              {isEdit ? "Edit Job" : "Add New Job"}
            </DialogTitle>
          </DialogHeader>

          {waitingForData ? (
            <div
              className="flex flex-col gap-4 overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-6"
              aria-busy="true"
            >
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
                className={cn(
                  "flex min-h-0 min-w-0 flex-1 flex-col",
                  // iOS Safari zooms the page when an input under 16px is
                  // focused, which is what shifts the form around. 16px on
                  // phones only; your normal sizes apply from sm up.
                  "max-sm:[&_input]:text-base max-sm:[&_textarea]:text-base max-sm:[&_select]:text-base",
                  // Native date inputs on iOS have a wide intrinsic width
                  "[&_input[type=date]]:min-w-0 [&_input[type=date]]:appearance-none",
                )}
                noValidate
              >
                {/* Scrollable body — vertical only, never sideways */}
                <div
                  ref={bodyScrollRef}
                  className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-4 [-webkit-overflow-scrolling:touch] sm:px-6 sm:py-5"
                >
                  <div className="flex min-w-0 flex-col gap-5">
                    {/* Row 1: Date + Location */}
                    <div className={FIELD_GRID}>
                      <FormInput
                        type="date"
                        label="Date"
                        name="date"
                        placeholder="Select date"
                        value={form.watch("date")}
                        required
                      />
                      <FormCombobox
                        name="locationId"
                        label="Location"
                        placeholder="Select Or Search"
                        options={locationOptions}
                        value={form.watch("locationId") ?? ""}
                        onChange={(v) =>
                          form.setValue("locationId", v, {
                            shouldValidate: true,
                          })
                        }
                        setSearch={setLocationSearch}
                        required
                        onAdd={
                          canCreateLocation
                            ? () => setAddLocationOpen(true)
                            : undefined
                        }
                        valueLabel={
                          resolveLabel(
                            form.watch("locationId"),
                            locationOptions,
                          ) || undefined
                        }
                      />
                    </div>

                    {/* Row 2: Customer + Book Serial No */}
                    <div className={FIELD_GRID}>
                      <FormCombobox
                        name="customerId"
                        label="Customer Name"
                        placeholder="Select Or Search"
                        options={customerOptions}
                        value={form.watch("customerId") ?? ""}
                        onChange={(v) =>
                          form.setValue("customerId", v, {
                            shouldValidate: true,
                          })
                        }
                        setSearch={setCustomerSearch}
                        required
                        onAdd={
                          canCreateCustomer
                            ? () => setAddCustomerOpen(true)
                            : undefined
                        }
                        valueLabel={
                          resolveLabel(
                            form.watch("customerId"),
                            customerOptions,
                          ) || undefined
                        }
                      />
                      <FormField
                        control={form.control}
                        name="bookSerialNo"
                        render={({ field }) => (
                          <FormItem className="flex min-h-[63px] w-full min-w-0 max-w-[508px] flex-col gap-[10px] space-y-0">
                            <FormLabel className="flex gap-1 font-poppins text-[12px] font-medium leading-[100%] tracking-[0%] text-black">
                              Book Serial No
                              <span className="text-[12px] font-medium text-red-500">
                                *
                              </span>
                            </FormLabel>
                            <div className="flex w-full min-w-0 items-stretch gap-2">
                              <FormControl>
                                <Input
                                  {...field}
                                  type="text"
                                  required
                                  readOnly={isAutoSerial}
                                  placeholder={
                                    isAutoSerial
                                      ? "Auto-generated"
                                      : "Enter book serial number"
                                  }
                                  value={field.value ?? ""}
                                  className={cn(
                                    "min-w-0 flex-1",
                                    isAutoSerial &&
                                      "cursor-default bg-[#E6E6E6] text-[#333333]",
                                  )}
                                />
                              </FormControl>
                              <button
                                type="button"
                                aria-label="Configure serial number settings"
                                title="Serial number settings"
                                onClick={() => setNumberSettingOpen(true)}
                                className="flex size-9 shrink-0 items-center justify-center rounded-md border border-input bg-background text-black transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <Settings className="size-4" />
                              </button>
                            </div>
                            <FormMessage className="text-[12px]" />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Row 3: Job items */}
                    <section className="flex min-w-0 flex-col gap-3">
                      <div className="flex items-center justify-between gap-2 border-t border-[#D5D5D5] pt-4">
                        <p className={labelCls}>
                          Job Items
                          <span className="ml-0.5 text-red-500">*</span>
                        </p>
                        <span className="text-[11px] text-[#848484]">
                          {fields.length}/{MAX_ITEMS}
                        </span>
                      </div>

                      <p className="hidden text-[11px] text-[#848484] lg:block xl:hidden">
                        Swipe sideways to see all columns.
                      </p>

                      <div
                        ref={rowsScrollRef}
                        className="min-w-0 lg:overflow-x-auto lg:overscroll-x-contain lg:rounded-[12px] lg:border lg:border-[#D5D5D5] lg:bg-[#EFEFEF] lg:[-webkit-overflow-scrolling:touch]"
                      >
                        <div
                          className={`flex min-w-0 flex-col gap-3 lg:gap-0 lg:divide-y lg:divide-[#E0E0E0] ${TABLE_MIN_W}`}
                        >
                          {/* Header row */}
                          <div
                            className={`hidden lg:grid ${GRID_GAP} bg-[#F5F5F5] px-3 py-2 ${COLS}`}
                            aria-hidden="true"
                          >
                            {HEADERS.map((h, i) => (
                              <span
                                key={i}
                                className="truncate text-[12px] font-medium text-black"
                              >
                                {h.label}
                                {h.required && (
                                  <span className="ml-0.5 text-red-500">*</span>
                                )}
                              </span>
                            ))}
                          </div>

                          {fields.map((field, index) => {
                            const fig = rowFigures[index] ?? calcItem(0, 0);
                            const jobNameId = form.watch(
                              `items.${index}.jobNameId`,
                            );
                            const canRemove = fields.length > 1;

                            return (
                              <div
                                key={field.id}
                                id={`job-item-${field.id}`}
                                className={`grid min-w-0 grid-cols-2 items-start rounded-[12px] border border-[#D5D5D5] bg-white p-3.5 lg:rounded-none lg:border-0 lg:bg-transparent lg:px-3 lg:py-3 ${GRID_GAP} ${COLS} ${HIDE_ROW_LABELS}`}
                              >
                                {/* # */}
                                <span className="order-1 flex h-8 items-center text-[12px] font-semibold text-[#585858] lg:order-none lg:text-[#848484]">
                                  <span className="mr-1 lg:hidden">Item</span>
                                  <span className="lg:hidden">#</span>
                                  {index + 1}
                                </span>

                                <div className="order-3 col-span-2 min-w-0 sm:col-span-1 lg:order-none lg:col-span-1">
                                  <FormInput
                                    type="text"
                                    label="Job Code"
                                    name={`items.${index}.jobCode`}
                                    placeholder="Job code"
                                    value={form.watch(
                                      `items.${index}.jobCode`,
                                    )}
                                    required
                                  />
                                </div>

                                {/* Job Name: select + wider "+" button */}
                                <div className="order-4 col-span-2 min-w-0 sm:col-span-1 lg:order-none lg:col-span-1">
                                  <FormCombobox
                                    name={`items.${index}.jobNameId`}
                                    label="Job Name"
                                    placeholder="Select Or Search"
                                    options={jobNameOptions}
                                    value={jobNameId ?? ""}
                                    onChange={(v) =>
                                      form.setValue(
                                        `items.${index}.jobNameId`,
                                        v,
                                        { shouldValidate: true },
                                      )
                                    }
                                    setSearch={setJobNameSearch}
                                    required
                                    onAdd={
                                      canCreateJobName
                                        ? () => setAddJobNameRowIndex(index)
                                        : undefined
                                    }
                                    addButtonClassName="w-11 sm:w-10"
                                    valueLabel={
                                      resolveLabel(jobNameId, jobNameOptions) ||
                                      undefined
                                    }
                                  />
                                </div>

                                <div className="order-5 col-span-2 min-w-0 sm:col-span-1 lg:order-none lg:col-span-1">
                                  <FormInput
                                    type="text"
                                    label="LPO Number"
                                    name={`items.${index}.lpoNumber`}
                                    placeholder="LPO number"
                                    value={form.watch(
                                      `items.${index}.lpoNumber`,
                                    )}
                                    required
                                  />
                                </div>

                                <div className="order-6 col-span-2 min-w-0 sm:col-span-1 lg:order-none lg:col-span-1">
                                  <FormInput
                                    type="text"
                                    label="Note"
                                    name={`items.${index}.remark`}
                                    placeholder="Add a note"
                                    optional
                                    value={form.watch(`items.${index}.remark`)}
                                  />
                                </div>

                                <div className="order-7 col-span-1 min-w-0 lg:order-none">
                                  <FormInput
                                    type="number"
                                    label="Amount"
                                    name={`items.${index}.amount`}
                                    placeholder="0.00"
                                    value={form.watch(`items.${index}.amount`)}
                                    required
                                  />
                                </div>

                                <div className="order-8 col-span-1 min-w-0 lg:order-none">
                                  {(() => {
                                    const isVat =
                                      watchedItems[index]?.isVatApplicable;
                                    const vatPct =
                                      watchedItems[index]?.vatPercentage;
                                    const selectVal =
                                      isVat === false || vatPct === 0
                                        ? "0"
                                        : String(vatPct ?? DEFAULT_VAT);
                                    const vatOptions =
                                      selectVal !== "0" && selectVal !== "5"
                                        ? [
                                            ...VAT_OPTIONS,
                                            {
                                              label: `${selectVal}%`,
                                              value: selectVal,
                                            },
                                          ]
                                        : VAT_OPTIONS;

                                    return (
                                      <FormCombobox
                                        name={`items.${index}.vatPercentage`}
                                        label="VAT"
                                        placeholder="Select VAT"
                                        options={vatOptions}
                                        value={selectVal}
                                        valueLabel={
                                          selectVal === "0"
                                            ? "Non VAT"
                                            : `${selectVal}%`
                                        }
                                        searchable={false}
                                        required
                                        onChange={(val) => {
                                          if (val === "0") {
                                            form.setValue(
                                              `items.${index}.isVatApplicable`,
                                              false,
                                              { shouldValidate: true },
                                            );
                                            form.setValue(
                                              `items.${index}.vatPercentage`,
                                              0,
                                              { shouldValidate: true },
                                            );
                                          } else {
                                            const pct =
                                              Number(val) || DEFAULT_VAT;
                                            form.setValue(
                                              `items.${index}.isVatApplicable`,
                                              true,
                                              { shouldValidate: true },
                                            );
                                            form.setValue(
                                              `items.${index}.vatPercentage`,
                                              pct,
                                              { shouldValidate: true },
                                            );
                                          }
                                        }}
                                      />
                                    );
                                  })()}
                                </div>

                                {/* Total (read only) + VAT under it */}
                                <div className="order-9 col-span-2 flex min-w-0 flex-col gap-1 border-t border-[#ECECEC] pt-2 lg:order-none lg:col-span-1 lg:border-0 lg:pt-0">
                                  <div className="flex items-center justify-between lg:hidden">
                                    <span className="text-[11px] font-medium text-[#585858]">
                                      Item Total
                                    </span>
                                    <span className="text-[10px] text-[#6B6B6B]">
                                      VAT {formatAmount(fig.vatAmount)}
                                    </span>
                                  </div>
                                  <div
                                    className="flex h-8 min-w-0 items-center justify-end rounded-[8px] border border-[#ACACAC] bg-[#E6E6E6] px-2"
                                    aria-live="polite"
                                  >
                                    <span className="truncate text-[13px] font-semibold text-black">
                                      {formatAmount(fig.total)}
                                    </span>
                                  </div>
                                  <span className="hidden truncate text-right text-[10px] text-[#6B6B6B] lg:block">
                                    VAT {formatAmount(fig.vatAmount)}
                                  </span>
                                </div>

                                {/* Delete */}
                                <div className="order-2 flex justify-end lg:order-none lg:justify-center">
                                  <button
                                    type="button"
                                    onClick={() => remove(index)}
                                    disabled={!canRemove}
                                    aria-label={`Remove item ${index + 1}`}
                                    title="Remove item"
                                    className="flex size-8 shrink-0 items-center justify-center rounded-[8px] border border-red-200 bg-white text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    <Trash2 className="size-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {itemsError && (
                        <p className="text-[11px] leading-[1.3] text-red-500">
                          {itemsError}
                        </p>
                      )}

                      {/* Add Item: below the rows, at the end */}
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={addItem}
                          disabled={fields.length >= MAX_ITEMS}
                          className="flex h-10 w-full items-center justify-center gap-2 rounded-[8px] bg-black px-4 text-[12px] font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:text-[13px]"
                        >
                          <Plus className="size-4" />
                          Add Item
                        </button>
                      </div>

                      {/* Grand total */}
                      <div className="rounded-[12px] border border-[#ACACAC] bg-white p-3 sm:ml-auto sm:w-[320px] sm:p-4">
                        <dl className="flex flex-col gap-2 text-[12px] sm:text-[13px]">
                          <div className="flex items-center justify-between gap-3 text-[#585858]">
                            <dt>Subtotal</dt>
                            <dd className="min-w-0 truncate">
                              {formatAmount(totals.subtotal)}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-3 text-[#585858]">
                            <dt>VAT</dt>
                            <dd className="min-w-0 truncate">
                              {formatAmount(totals.vat)}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-3 border-t border-[#D5D5D5] pt-2 text-black">
                            <dt className="font-semibold">Grand Total</dt>
                            <dd className="min-w-0 truncate text-[15px] font-semibold sm:text-[16px]">
                              {formatAmount(totals.grand)}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </section>

                    {/* Images */}
                    <div className="min-w-0 border-t border-[#D5D5D5] pt-4">
                      <FormImageUpload
                        name="hardCopyImageUrls"
                        label="Hard Copy Images"
                        required
                        maxFiles={MAX_IMAGES}
                        maxSizeMB={MAX_IMAGE_MB}
                        onUploadingChange={setImageUploading}
                      />
                    </div>
                  </div>
                </div>

                {/* Sticky footer */}
                <div className="shrink-0 border-t border-[#D5D5D5] bg-[#EFEFEF] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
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
                </div>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>

      <AddLocationDialog
        open={addLocationOpen && canCreateLocation}
        onOpenChange={setAddLocationOpen}
        onCreated={(created) => {
          addLabels([[created._id, created.name]]);
          form.setValue("locationId", created._id, { shouldValidate: true });
        }}
      />

      <AddCustomerDialog
        open={addCustomerOpen && canCreateCustomer}
        onOpenChange={setAddCustomerOpen}
        onCreated={(created) => {
          addLabels([[created._id, created.name]]);
          form.setValue("customerId", created._id, { shouldValidate: true });
        }}
      />

      <AddJobNameDialog
        open={addJobNameRowIndex !== null && canCreateJobName}
        onOpenChange={(next) => {
          if (!next) setAddJobNameRowIndex(null);
        }}
        onCreated={(created) => {
          if (addJobNameRowIndex === null) return;
          addLabels([[created._id, created.name]]);
          form.setValue(
            `items.${addJobNameRowIndex}.jobNameId`,
            created._id,
            { shouldValidate: true },
          );
        }}
      />
      <NumberSettingModal
        open={numberSettingOpen}
        onClose={() => setNumberSettingOpen(false)}
        settingId={numberSetting?._id}
        onSaveSuccess={({ mode, serialNumber }) => {
          if (isEdit) return;
          if (mode === "Auto") {
            form.setValue("bookSerialNo", serialNumber, {
              shouldValidate: true,
            });
          } else {
            form.setValue("bookSerialNo", "", { shouldValidate: false });
          }
        }}
      />
    </>
  );
}