"use client";
import AddUserGroup from "@/src/components/user-group/AddUserGroupDialogue";
import { useParams } from "next/navigation";

export default function EditUserGroup() {
  const params = useParams();
  const actualParams = params.id;
  return (
    <div>
      <AddUserGroup isEdit={true} groupId={String(actualParams)} />
    </div>
  );
}
