"use client";

import { Button } from "@/src/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";
import { JobNames } from "@/src/interfaces/job-names/getAll.type";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { AddJobNameDialog } from "./AddJobNameDialogue";


interface AddJobNameProps {
  isEdit: boolean;
  id?: string;
  jobName?: JobNames | null;
}

const AddJobName = ({ isEdit, id, jobName }: AddJobNameProps) => {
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
          Add New Job Name
        </Button>
      )}

      <AddJobNameDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        isEdit={isEdit}
        jobNameId={id}
        jobName={jobName}
      />
    </>
  );
};

export default AddJobName;