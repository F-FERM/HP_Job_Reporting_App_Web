import { Button } from "@/src/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { AddUserDialog } from "./AddUserDialogue";

interface AddUserProps {
  isEdit: boolean;
  id?: string;
}

const AddUser = ({ isEdit, id }: AddUserProps) => {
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
          onClick={() => setIsDialogOpen(true)}
        >
          <Plus />
          Add New User
        </Button>
      )}

      <AddUserDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        isEdit={isEdit}
        userId={id}
      />
    </>
  );
};

export default AddUser;