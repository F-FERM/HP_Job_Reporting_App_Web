"use client";
import AddUserGroup, {
  UserGroupSkeleton,
} from "@/src/components/user-group/AddUserGroupDialogue";
import { useParams } from "next/navigation";
import { Suspense } from "react";

function EditUserGroupContent() {
  const params = useParams<{ id: string }>();
  const groupId = Array.isArray(params.id) ? params.id[0] : params.id;

  return (
    <div>
      <AddUserGroup isEdit={true} groupId={groupId} />
    </div>
  );
}

export default function EditUserGroup() {
  return (
    <Suspense fallback={<UserGroupSkeleton />}>
      <EditUserGroupContent />
    </Suspense>
  );
}
