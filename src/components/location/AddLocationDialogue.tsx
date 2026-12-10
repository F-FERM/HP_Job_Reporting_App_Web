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


import { AddLocationsPayload } from "@/src/interfaces/locations/create.type";


import FormInput from "../form/FormInput";
import { LoadingButton } from "../ui/LoadinButton";
import { Location } from "@/src/interfaces/locations/getAll.type";
import { CreatedOption } from "@/src/api/customer/hooks/create.hook";
import { ListLocationByIdApi } from "@/src/api/location/api/getById";
import { useAddLocation } from "@/src/api/location/hooks/create.hook";
import { useEditLocation } from "@/src/api/location/hooks/update.hook";

const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Location name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
});

export type LocationFormData = z.infer<typeof formSchema>;

const EMPTY: LocationFormData = { name: "" };

interface AddLocationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEdit?: boolean;
  locationId?: string;
  location?: Location | null;
  onCreated?: (location: CreatedOption) => void;
}

export function AddLocationDialog({
  open,
  onOpenChange,
  isEdit = false,
  locationId,
  location,
  onCreated,
}: AddLocationDialogProps) {
  const form = useForm<LocationFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const { data: locationData, isFetching } = useQuery({
    queryKey: ["locationById", locationId],
    queryFn: () => ListLocationByIdApi(String(locationId)),
    enabled: open && isEdit && !!locationId,
  });

  const { mutate: AddLocation, isPending } = useAddLocation({
    form,
    onOpenChange,
    onCreated,
  });
  const { mutate: EditLocation, isPending: EditPending } = useEditLocation({
    form,
    onOpenChange,
  });

  const saving = isEdit ? EditPending : isPending;

  const handleSubmit = (data: LocationFormData) => {
    const payload: AddLocationsPayload = { name: data.name.trim() };

    if (isEdit) {
      EditLocation({ id: String(locationId), value: payload });
    } else {
      AddLocation(payload);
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
    const fetched = (locationData as any)?.data ?? locationData;
    const source = fetched?._id ? fetched : location;
    if (source?._id) form.reset({ name: source.name ?? "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit, locationData, location]);

  // Add: always start empty
  useEffect(() => {
    if (open && !isEdit) form.reset(EMPTY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit]);

  const waitingForData = isEdit && !location && isFetching && !locationData;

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
            {isEdit ? "Edit Location" : "Add New Location"}
          </DialogTitle>
        </DialogHeader>

        {waitingForData ? (
          <div className="mt-4 flex flex-col gap-4" aria-busy="true">
            <div className="flex flex-col gap-[10px]">
              <div className="h-3 w-28 animate-pulse rounded bg-[#D9D9D9]" />
              <div className="h-9 w-full animate-pulse rounded-md bg-[#D9D9D9]" />
            </div>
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
                label="Location Name"
                name="name"
                placeholder="Enter location name"
                value={form.watch("name")}
                required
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
                    {isEdit ? "Update Location" : "Save Location"}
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