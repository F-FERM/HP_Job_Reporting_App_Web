"use client";

import { Button } from "@/src/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";
import { JobForm } from "@/src/interfaces/job-form/getAll.type";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { AddJobFormDialog } from "./AddJobFormDialogue";


interface AddJobFormProps {
  isEdit: boolean;
  id?: string;
  jobForm?: JobForm | null;
}

const AddJobForm = ({ isEdit, id, jobForm }: AddJobFormProps) => {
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
          Add New Job
        </Button>
      )}

      <AddJobFormDialog

        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        isEdit={isEdit}
        jobFormId={id}
        jobForm={jobForm}
      />
    </>
  );
};

export default AddJobForm;