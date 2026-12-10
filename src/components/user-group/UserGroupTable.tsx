"use client";

import { AlignLeft, CalendarDays, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "../ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import UserGroupTableSkeleton from "./UserGroupSkeletonLoading";
import { Privilege } from "@/src/interfaces/privilege/getAll.type";
import { useDeletePrivilege } from "@/src/api/privilege/hooks/delete.hook";
import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import { ConfirmationDialog } from "../common/ConfirmationDialogue";

// One place for every user-group URL
export const USER_GROUP_ROUTE = "/job-reporting/settings/user-group";

interface UserGroupTableProps {
  data: Privilege[];
  currentPage: number;
  itemsPerPage: number;
  isLoading?: boolean;
  onRowClick?: (group: Privilege) => void;
}

const TYPE_STYLE = {
  system: "bg-[#EDE7F640] text-[#6D28D9] border-[#C4B5FD]",
  custom: "bg-[#BFBFBF40] text-[#585858] border-[#ACACAC]",
};

const formatDateIN = (d?: string) =>
  d ? new Date(d).toLocaleDateString("en-IN") : "-";

// Modules the group can access (any permission switched on)
const accessibleModules = (group: Privilege) =>
  (group.modulePermissions ?? [])
    .filter((p) => p.canCreate || p.canRead || p.canUpdate || p.canDelete)
    .map((p) => p.moduleId?.label || p.moduleId?.identity)
    .filter(Boolean) as string[];

const ModuleChips = ({ modules, max = 3 }: { modules: string[]; max?: number }) => {
  if (!modules.length) return <span>No access</span>;
  const shown = modules.slice(0, max);
  const extra = modules.length - shown.length;
  return (
    <div className="flex min-w-0 flex-wrap gap-1">
      {shown.map((m) => (
        <span
          key={m}
          title={m}
          className="max-w-[140px] truncate rounded-full border border-[#ACACAC] bg-white px-2 py-[2px] text-[11px] leading-[1.3] text-[#585858]"
        >
          {m}
        </span>
      ))}
      {extra > 0 && (
        <span
          title={modules.slice(max).join(", ")}
          className="rounded-full border border-[#ACACAC] bg-white px-2 py-[2px] text-[11px] leading-[1.3] text-[#848484]"
        >
          +{extra}
        </span>
      )}
    </div>
  );
};

const UserGroupTable = ({
  data,
  currentPage,
  itemsPerPage,
  isLoading,
  onRowClick,
}: UserGroupTableProps) => {
  const router = useRouter();
  const { canUpdate, canDelete } = usePermissions(MODULES.PRIVILEGE);
  const [groupToDelete, setGroupToDelete] = useState<Privilege | null>(null);
  const { mutate: DeleteUserGroup, isPending } = useDeletePrivilege();

  const handleConfirmDelete = () => {
    if (!groupToDelete) return;
    DeleteUserGroup(
      { id: groupToDelete._id, privilegeName: groupToDelete.name },
      { onSuccess: () => setGroupToDelete(null) },
    );
  };

  const handleConfirmDialogClose = (open: boolean) => {
    if (!open && !isPending) setGroupToDelete(null);
  };

  if (isLoading) return <UserGroupTableSkeleton />;

  if (data.length === 0) {
    return (
      <div className="rounded-[10px] bg-[#EFEFEF] py-12 text-center font-poppins text-[12px] text-[#848484]">
        No user groups found
      </div>
    );
  }

  return (
    <>
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {data.map((group, index) => {
          const modules = accessibleModules(group);
          const number = (currentPage - 1) * itemsPerPage + index + 1;

          return (
            <article
              key={group._id}
              role={onRowClick ? "button" : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onClick={() => onRowClick?.(group)}
              onKeyDown={(e) => {
                if (onRowClick && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  onRowClick(group);
                }
              }}
              className={`flex min-h-[150px] min-w-0 flex-col gap-[6px] rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF] pb-[13px] pl-[15px] pr-[14px] pt-[14px] font-poppins transition-colors ${
                onRowClick
                  ? "cursor-pointer hover:border-[#585858] focus-visible:border-[#585858] focus-visible:outline-none"
                  : ""
              }`}
            >
              {/* Top: number + type, name, actions */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-[5px]">
                  <div className="flex flex-wrap items-center gap-[6px]">
                    <span className="inline-flex h-[13px] w-fit items-center rounded-full border border-[#ACACAC] bg-[#BFBFBF40] px-2 text-[10px] leading-none text-[#585858]">
                      #{number}
                    </span>
                    <span
                      className={`inline-flex rounded-full border px-2 py-[1px] text-[10px] font-medium leading-none ${
                        group.isSystemGenerated ? TYPE_STYLE.system : TYPE_STYLE.custom
                      }`}
                    >
                      {group.isSystemGenerated ? "System" : "Custom"}
                    </span>
                  </div>
                  <h3
                    className="truncate text-[14px] font-semibold leading-[1.3] text-black"
                    title={group.name}
                  >
                    {group.name || "-"}
                  </h3>
                </div>

                {/* System groups can't be edited or deleted */}
                {!group.isSystemGenerated && (canUpdate || canDelete) && (
                  <div
                    className="flex shrink-0 items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    {canUpdate && (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              type="button"
                              aria-label="Edit"
                              variant="editicon"
                              onClick={() =>
                                router.push(`${USER_GROUP_ROUTE}/edit/${group._id}`)
                              }
                            >
                              <Pencil className="size-4 text-primary" />
                            </Button>
                          }
                        />
                        <TooltipContent>Edit</TooltipContent>
                      </Tooltip>
                    )}

                    {canDelete && (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              type="button"
                              aria-label="Delete"
                              variant="deleteicon"
                              onClick={() => setGroupToDelete(group)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          }
                        />
                        <TooltipContent>Delete</TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                )}
              </div>

              {/* Details */}
              <ul className="flex flex-col gap-[6px] border-t border-[#BDBDBD] pt-[6px] text-[12px] leading-[1.3] text-[#6B6B6B]">
                <li className="flex items-start gap-2">
                  <AlignLeft className="mt-[1px] size-[13px] shrink-0" />
                  <span className="line-clamp-2 break-words" title={group.description}>
                    {group.description || "-"}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-[2px] size-[13px] shrink-0" />
                  <ModuleChips modules={modules} />
                </li>
              </ul>

              {/* Footer */}
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#BDBDBD] pt-[6px]">
                <p className="text-[11px] uppercase leading-[1.3] text-[#848484]">
                  Created On
                </p>
                <p className="flex items-center gap-1 text-[12px] font-medium text-black">
                  <CalendarDays className="size-[13px] shrink-0 text-[#848484]" />
                  {formatDateIN(group.createdAt)}
                </p>
              </div>
            </article>
          );
        })}
      </section>

      <ConfirmationDialog
        open={!!groupToDelete && canDelete}
        onOpenChange={handleConfirmDialogClose}
        onConfirm={handleConfirmDelete}
        message={`Are you sure you want to delete user group "${groupToDelete?.name}"?`}
        isPending={isPending}
      />
    </>
  );
};

export default UserGroupTable;