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
import { useAddCustomer } from "@/src/api/customer/hooks/create.hook";
import { useEditCustomer } from "@/src/api/customer/hooks/update.hook";
import { buildPhone, splitPhone } from "../helpers/SplitPhone";
import FormInput from "../form/FormInput";
import FormPhoneNumberInput from "../form/FormPhoneNumberInput";
import { LoadingButton } from "../ui/LoadinButton";

export const DEFAULT_COUNTRY_CODE = "+91";

// `name` and `phone` are required, email/address are optional
const formSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must be at most 100 characters"),
    countryCode: z.string(),
    phone: z.string().min(1, "Mobile number is required"),
    email: z
      .string()
      .optional()
      .refine(
        (v) => !v || z.string().email().safeParse(v).success,
        "Enter a valid email",
      ),
    address: z.string().optional(),
    isActive: z.boolean(),
  })
  .superRefine((d, ctx) => {
    if (!d.phone) return;
    const valid =
      d.countryCode === "+91"
        ? d.phone.length === 10
        : d.phone.length >= 6 && d.phone.length <= 15;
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
  name: "",
  countryCode: DEFAULT_COUNTRY_CODE,
  phone: "",
  email: "",
  address: "",
  isActive: true,
};

interface AddCustomerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEdit?: boolean;
  customerId?: string;
}

export function AddCustomerDialog({
  open,
  onOpenChange,
  isEdit = false,
  customerId,
}: AddCustomerDialogProps) {
  const form = useForm<CustomerFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const { data: customerData } = useQuery({
    queryKey: ["customerById", customerId],
    queryFn: () => ListCustomerByIdApi(String(customerId)),
    enabled: open && isEdit && !!customerId,
  });

  const { mutate: AddCustomer, isPending } = useAddCustomer({
    form,
    onOpenChange,
  });
  const { mutate: EditCustomer, isPending: EditPending } = useEditCustomer({
    form,
    onOpenChange,
  });

  const isActive = form.watch("isActive");
  const countryCode = form.watch("countryCode");

  const handleSubmit = (data: CustomerFormData) => {
    const payload = {
      name: data.name.trim(),
      phone: buildPhone(data.countryCode, data.phone),
      email: (data.email ?? "").trim(),
      address: (data.address ?? "").trim(),
      isActive: data.isActive,
    };

    if (isEdit) {
      EditCustomer({ id: String(customerId), value: payload });
    } else {
      AddCustomer(payload);
    }
  };

  function onclose(value: boolean) {
    onOpenChange(value);
    form.reset(EMPTY);
  }

  // Fill the form when editing (data loaded from getById)
  useEffect(() => {
    if (open && isEdit && customerData?.data) {
      const c = customerData.data;
      const { countryCode, phone } = splitPhone(c.phone ?? "");
      form.reset({
        name: c.name,
        countryCode,
        phone,
        email: c.email ?? "",
        address: c.address ?? "",
        isActive: c.isActive,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit, customerData]);

  return (
    <Dialog open={open} onOpenChange={onclose}>
      <DialogContent
        aria-describedby={undefined}
        className="
          max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-[calc(100%-1.5rem)]
          gap-0 overflow-y-auto rounded-[16px] border-0 bg-[#EFEFEF] p-4 font-poppins
          sm:w-[calc(100%-3rem)] sm:max-w-[600px] sm:rounded-[20px] sm:p-6
          md:max-w-[680px]
          lg:max-w-[760px] lg:p-8
          xl:max-w-[820px]
        "
      >
        <DialogHeader className="border-b border-[#D5D5D5] pb-3 text-left">
          <DialogTitle className="text-[14px] font-semibold text-black sm:text-[16px] lg:text-[18px]">
            {isEdit ? "Edit Customer" : "Add New Customer"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="mt-4 flex flex-col gap-4"
          >
            {/* Name + Phone */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
                required
                defaultCountryCode={countryCode}
                onChange={(_, code) => form.setValue("countryCode", code)}
              />
            </div>

            {/* Email + Address */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormInput
                type="text"
                label="Email"
                name="email"
                placeholder="Email address"
                value={form.watch("email")}
              />

              <FormInput
                type="text"
                label="Address"
                name="address"
                placeholder="Street / Apartment Address"
                value={form.watch("address")}
              />
            </div>

            <div className="rounded-[10px] border border-[#ACACAC] px-3 py-3">
              <label className="flex cursor-pointer items-center gap-2 text-[14px] text-black">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => form.setValue("isActive", e.target.checked)}
                  className="size-4 cursor-pointer accent-black"
                />
                Active customer
              </label>
            </div>

            <DialogFooter className="mt-2">
              <div className="flex w-full flex-col-reverse gap-3 sm:w-auto sm:flex-row sm:justify-end sm:gap-2">
                <Button
                  type="button"
                  variant="cancel"
                  className="w-full sm:w-auto"
                  onClick={() => onclose(false)}
                >
                  Cancel
                </Button>
                <LoadingButton
                  type="submit"
                  variant="save"
                  className="w-full sm:w-auto"
                  loading={isEdit ? EditPending : isPending}
                >
                  {isEdit ? "Update Customer" : "Save Customer"}
                </LoadingButton>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}