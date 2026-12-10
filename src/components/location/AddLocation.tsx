"use client";

import { Button } from "@/src/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";
import { Location as LocationItem } from "@/src/interfaces/locations/getAll.type";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { AddLocationDialog } from "./AddLocationDialogue";


interface AddLocationProps {
  isEdit: boolean;
  id?: string;
  location?: LocationItem | null;
}

const AddLocation = ({ isEdit, id, location }: AddLocationProps) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      {isEdit ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="editicon"
                size="icon"
                aria-label="Edit"
                onClick={() => setIsDialogOpen(true)}
              >
                <Pencil className="size-4" />
              </Button>
            }
          />
          <TooltipContent>
            <p>Edit</p>
          </TooltipContent>
        </Tooltip>
      ) : (
        <Button
          type="button"
          variant="create"
          className="w-full sm:w-auto"
          onClick={() => setIsDialogOpen(true)}
        >
          <Plus />
          Add New Location
        </Button>
      )}

      <AddLocationDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        isEdit={isEdit}
        locationId={id}
        location={location}
      />
    </>
  );
};

export default AddLocation;