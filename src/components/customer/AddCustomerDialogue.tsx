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

import { ListCustomerByIdApi } from "@/src/api/customer/api/getById";
import { CreatedOption, useAddCustomer } from "@/src/api/customer/hooks/create.hook";
import { useEditCustomer } from "@/src/api/customer/hooks/update.hook";
import { AddCustomerPayload } from "@/src/interfaces/customer/create.type";
import { Customer } from "@/src/interfaces/customer/getAll.type";

import FormInput from "../form/FormInput";
import FormPhoneNumberInput from "../form/FormPhoneNumberInput";
import { buildPhone, splitPhone } from "../helpers/SplitPhone";
import { LoadingButton } from "../ui/LoadinButton";

export const DEFAULT_COUNTRY_CODE = "+971";

// `code` and `name` are required. `phone` and `remark` are optional,
// but a phone number that IS entered must be valid.
const formSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1, "Customer code is required")
      .max(50, "Customer code must be at most 50 characters"),
    name: z
      .string()
      .trim()
      .min(1, "Customer name is required")
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must be at most 100 characters"),
    countryCode: z.string(),
    phone: z.string().optional(),
    remark: z
      .string()
      .max(250, "Remark must be at most 250 characters")
      .optional(),
  })
  .superRefine((d, ctx) => {
    const phone = d.phone ?? "";
    if (!phone) return; // optional: empty is fine
    const valid =
      d.countryCode === "+91"
        ? phone.length === 10
        : phone.length >= 6 && phone.length <= 15;
    if (!valid) {
      ctx.addIssue({
        code: "custom",
        path: ["phone"],
        message:
          d.countryCode === "+91"
            ? "Enter a valid 10-digit mobile number"
            : "Enter a valid mobile number",
      });
    }
  });

export type CustomerFormData = z.infer<typeof formSchema>;

const EMPTY: CustomerFormData = {
  code: "",
  name: "",
  countryCode: DEFAULT_COUNTRY_CODE,
  phone: "",
  remark: "",
};

interface AddCustomerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEdit?: boolean;
  customerId?: string;
  /** Optional: the customer from the list, so the form fills instantly */
  customer?: Customer | null;
  onCreated?: (customer: CreatedOption) => void;
}

// Turn a saved customer into form values (handles empty phone)
const toFormValues = (c: Partial<Customer>): CustomerFormData => {
  const parts = c.phone ? splitPhone(c.phone) : null;
  return {
    code: c.code ?? "",
    name: c.name ?? "",
    countryCode: parts?.countryCode || DEFAULT_COUNTRY_CODE,
    phone: parts?.phone ?? "",
    remark: c.remark ?? "",
  };
};

export function AddCustomerDialog({
  open,
  onOpenChange,
  isEdit = false,
  customerId,
  customer,
  onCreated,
}: AddCustomerDialogProps) {
  const form = useForm<CustomerFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const { data: customerData, isFetching } = useQuery({
    queryKey: ["customerById", customerId],
    queryFn: () => ListCustomerByIdApi(String(customerId)),
    enabled: open && isEdit && !!customerId,
  });

  const { mutate: AddCustomer, isPending } = useAddCustomer({
    form,
    onOpenChange,
    onCreated,
  });
  const { mutate: EditCustomer, isPending: EditPending } = useEditCustomer({
    form,
    onOpenChange,
  });

  const countryCode = form.watch("countryCode");
  const saving = isEdit ? EditPending : isPending;

  const handleSubmit = (data: CustomerFormData) => {
    const phone = (data.phone ?? "").trim();

    const payload: AddCustomerPayload = {
      code: data.code.trim(),
      name: data.name.trim(),
      phone: phone ? buildPhone(data.countryCode, phone) : "",
      remark: (data.remark ?? "").trim(),
    };

    if (isEdit) {
      EditCustomer({ id: String(customerId), value: payload });
    } else {
      AddCustomer(payload);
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
    const fetched = (customerData as any)?.data ?? customerData;
    const source = fetched?._id ? fetched : customer;
    if (source?._id) form.reset(toFormValues(source));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit, customerData, customer]);

  // Add: always start empty
  useEffect(() => {
    if (open && !isEdit) form.reset(EMPTY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit]);

  const waitingForData = isEdit && !customer && isFetching && !customerData;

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
            {isEdit ? "Edit Customer" : "Add New Customer"}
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
                label="Customer Code"
                name="code"
                placeholder="Customer Code"
                value={form.watch("code")}
                required
              />

              <FormInput
                type="text"
                label="Customer Full Name"
                name="name"
                placeholder="Full Name"
                value={form.watch("name")}
                required
              />

              <FormPhoneNumberInput
                name="phone"
                label="Mobile Phone Number"
                placeholder="Mobile Number"
                optional
                defaultCountryCode={countryCode}
                onChange={(_, code) =>
                  form.setValue("countryCode", code, {
                    shouldValidate: !!form.getValues("phone"),
                  })
                }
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
                  >
                    {isEdit ? "Update Customer" : "Save Customer"}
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