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
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ListPrivilegeApi } from "@/src/api/privilege/api/getAll";

import { AddUserPayload } from "@/src/interfaces/user/create.type";
import FormCombobox from "../form/FormCombobox";
import FormInput from "../form/FormInput";
import { LoadingButton } from "../ui/LoadinButton";
import { useAddUser } from "@/src/api/users/hooks/create.hook";
import { useEditUser } from "@/src/api/users/hooks/update.hook";
import { ListUserByIdApi } from "@/src/api/users/api/getById";

const baseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username must be at most 50 characters")
    .regex(/^\S+$/, "Username cannot contain spaces"),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Enter a valid email address"),
  privilegeId: z.string().min(1, "Select a privilege"),
  password: z.string(),
});

export type UserFormData = z.infer<typeof baseSchema>;

// Password is required when adding, optional when editing.
const buildSchema = (isEdit: boolean) =>
  baseSchema.superRefine((d, ctx) => {
    if (!isEdit && !d.password) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: "Password is required",
      });
      return;
    }
    if (d.password && d.password.length < 8) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: "Password must be at least 8 characters",
      });
    }
  });

const EMPTY: UserFormData = {
  name: "",
  username: "",
  email: "",
  privilegeId: "",
  password: "",
};

interface AddUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEdit?: boolean;
  userId?: string;
}

export function AddUserDialog({
  open,
  onOpenChange,
  isEdit = false,
  userId,
}: AddUserDialogProps) {
  const schema = useMemo(() => buildSchema(isEdit), [isEdit]);
  const [privilegeSearch, setPrivilegeSearch] = useState("");
  // Remembers every privilege name we've seen, so the selected label
  // survives the options list being filtered by search.
  const [privilegeLabels, setPrivilegeLabels] = useState<
    Record<string, string>
  >({});

  const form = useForm<UserFormData>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  const { data: userData } = useQuery({
    queryKey: ["userById", userId],
    queryFn: () => ListUserByIdApi(String(userId)),
    enabled: open && isEdit && !!userId,
  });

  const { data: privilegeData } = useQuery({
    queryKey: ["privilegeList", privilegeSearch],
    queryFn: () =>
      ListPrivilegeApi({ page: 1, limit: 100, search: privilegeSearch }),
    enabled: open,
  });

  const privilegeOptions =
    privilegeData?.data?.map((p) => ({ value: p._id, label: p.name })) ?? [];

  useEffect(() => {
    if (!privilegeData?.data) return;
    setPrivilegeLabels((prev) => {
      const next = { ...prev };
      privilegeData.data.forEach((p) => {
        next[p._id] = p.name;
      });
      return next;
    });
  }, [privilegeData]);

  const selectedPrivilegeId = form.watch("privilegeId");
  const selectedPrivilegeLabel = privilegeLabels[selectedPrivilegeId] ?? "";

  const { mutate: AddUser, isPending } = useAddUser({ form, onOpenChange });
  const { mutate: EditUser, isPending: EditPending } = useEditUser({
    form,
    onOpenChange,
  });

  const handleSubmit = (data: UserFormData) => {
    const base = {
      name: data.name.trim(),
      username: data.username.trim(),
      email: data.email.trim(),
      privilegeId: data.privilegeId,
    };

    if (isEdit) {
      const payload: Partial<AddUserPayload> = {
        ...base,
        ...(data.password ? { password: data.password } : {}),
      };
      EditUser({ id: String(userId), value: payload as AddUserPayload });
    } else {
      const payload: AddUserPayload = { ...base, password: data.password };
      AddUser(payload);
    }
  };

  function onclose(value: boolean) {
    onOpenChange(value);
    form.reset(EMPTY);
    setPrivilegeSearch("");
  }

  // Fill the form when editing (handles both flat and { data } response shapes).
  useEffect(() => {
    if (!(open && isEdit && userData)) return;

    const u = (userData as any)?.data ?? userData;
    if (!u?._id) return;

    // If the API returns the populated privilege object, cache its label too.
    if (u.privilegeId && typeof u.privilegeId === "object") {
      setPrivilegeLabels((prev) => ({
        ...prev,
        [u.privilegeId._id]: u.privilegeId.name,
      }));
    }

    form.reset({
      name: u.name ?? "",
      username: u.username ?? "",
      email: u.email ?? "",
      privilegeId:
        typeof u.privilegeId === "string"
          ? u.privilegeId
          : (u.privilegeId?._id ?? ""),
      password: "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit, userData]);

  return (
    <Dialog open={open} onOpenChange={onclose}>
      <DialogContent
        aria-describedby={undefined}
        className="
          max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-[calc(100%-1.5rem)]
          gap-0 overflow-y-auto rounded-[16px] border-0 bg-[#EFEFEF] p-4 font-poppins
          sm:w-[calc(100%-3rem)] sm:max-w-[520px] sm:rounded-[20px] sm:p-5
          md:max-w-[560px]
          lg:max-w-[600px] lg:p-6
        "
      >
        <DialogHeader className="border-b border-[#D5D5D5] pb-3 text-left">
          <DialogTitle className="text-[14px] font-semibold text-black sm:text-[16px]">
            {isEdit ? "Edit User" : "Add New User"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="mt-4 flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput
                type="text"
                label="Full Name"
                name="name"
                placeholder="Full Name"
                value={form.watch("name")}
                required
              />

              <FormInput
                type="text"
                label="Username"
                name="username"
                placeholder="Username"
                value={form.watch("username")}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput
                type="email"
                label="Email"
                name="email"
                placeholder="name@example.com"
                value={form.watch("email")}
                required
              />

              {/* Privilege */}
              <div className="min-w-0">
                <FormCombobox
                  name="privilegeId"
                  label="User Permission"
                  placeholder="Select Or Search"
                  options={privilegeOptions}
                  value={form.watch("privilegeId") ?? ""}
                  onChange={(v) =>
                    form.setValue("privilegeId", v, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  setSearch={setPrivilegeSearch}
                  required
                  valueLabel={selectedPrivilegeLabel}
                />
              </div>
            </div>

            <FormInput
              type="password"
              label={isEdit ? "New Password" : "Password"}
              name="password"
              placeholder={
                isEdit ? "Leave blank to keep current password" : "Password"
              }
              value={form.watch("password")}
              required={!isEdit}
            />

            <DialogFooter className="mt-1">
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
                  {isEdit ? "Update User" : "Save User"}
                </LoadingButton>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}