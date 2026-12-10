"use client";


import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "../ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import UserGroupTableSkeleton from "./UserGroupSkeletonLoading";
import { Privilege } from "@/src/interfaces/privilege/getAll.type";
import { useDeletePrivilege } from "@/src/api/privilege/hooks/delete.hook";
import { formatDate } from "../helpers/FormatDate";
import { ConfirmationDialog } from "../common/ConfirmationDialogue";
import { PaginationComponent } from "../common/PaginationComponent";


interface UserGroupTableProps {
  data: Privilege[];
  currentPage: number;
  setCurrentPage: (page: number) => void;
  itemsPerPage: number;
  setItemsPerPage: (size: number) => void;
  totalItems: number;
  isLoading?: boolean;
  onRowClick?: (group: Privilege) => void;
}

const thClass =
  "py-2 px-3 text-[13px] lg:text-[14px] font-medium text-[#8E8E8E] uppercase tracking-wider whitespace-nowrap";

// ── Small pieces ───────────────────────────────────────────────────────
const SystemBadge = ({ isSystem }: { isSystem: boolean }) => (
  <span
    className={`inline-flex shrink-0 items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide ${
      isSystem ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-600"
    }`}
  >
    {isSystem ? "System" : "Custom"}
  </span>
);

const RoleChips = ({ roles, max = 3 }: { roles?: string[]; max?: number }) => {
  if (!roles?.length) return <span>-</span>;
  const shown = roles.slice(0, max);
  const extra = roles.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1">
      {shown.map((r) => (
        <span
          key={r}
          className="max-w-[140px] truncate px-2 py-0.5 rounded-full bg-gray-100 text-[13px] text-gray-700"
          title={r}
        >
          {r}
        </span>
      ))}
      {extra > 0 && (
        <span className="px-2 py-0.5 rounded-full bg-gray-100 text-[13px] text-gray-500">
          +{extra}
        </span>
      )}
    </div>
  );
};

// ── Main Component ─────────────────────────────────────────────────────
const UserGroupTable = ({
  data,
  currentPage,
  setCurrentPage,
  itemsPerPage,
  setItemsPerPage,
  totalItems,
  isLoading,
  onRowClick,
}: UserGroupTableProps) => {
  
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [groupToDelete, setGroupToDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const { mutate: DeleteUserGroup, isPending } = useDeletePrivilege();

  const openDeleteDialog = (id: string, name: string) => {
    setGroupToDelete({ id, name });
    setIsConfirmDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!groupToDelete) return;
    DeleteUserGroup(
      { id: groupToDelete.id, privilegeName: groupToDelete.name },
      {
        onSuccess: () => {
          setIsConfirmDialogOpen(false);
          setGroupToDelete(null);
        },
      },
    );
  };

  const handleConfirmDialogClose = () => {
    setIsConfirmDialogOpen(false);
    setGroupToDelete(null);
  };

  const handleItemsPerPageChange = (items: number) => {
    setItemsPerPage(items);
    setCurrentPage(1);
  };

  // Edit / Delete buttons (shared by table + mobile cards)
  const renderActions = (group: Privilege) => (
    <div
      className="flex items-center gap-1"
      onClick={(e) => e.stopPropagation()}
    >
    
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger >
              <Button  variant="editicon" size="icon">
                <Link
                  href={`/user-management/settings/user-group/edit/${group._id}`}
                  aria-label="Edit"
                >
                  <Pencil className="h-4 w-4 text-primary" />
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Edit</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
    

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger >
              <Button
                variant="deleteicon"
                size="icon"
                aria-label="Delete"
                onClick={() => openDeleteDialog(group._id, group.name)}
              >
                <Trash2 size={16} className="sm:w-5 sm:h-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Delete</TooltipContent>
          </Tooltip>
        </TooltipProvider>
  
    </div>
  );

  const renderBody = () => {
    if (isLoading) return <UserGroupTableSkeleton />;


    if (data.length === 0) {
      return (
        <p className="py-10 px-4 text-center text-sm text-gray-400">
          No user groups found.
        </p>
      );
    }

    return (
      <>
        {/* ── TABLE (md and above) ── */}
        <div
          className="hidden md:block w-full overflow-x-auto"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          <Table style={{ minWidth: "720px" }} className="w-full">
            <TableHeader>
              <TableRow>
                <TableHead className={thClass}>NO.</TableHead>
                <TableHead className={thClass}>NAME</TableHead>
                <TableHead className={thClass}>ROLES</TableHead>
                <TableHead className={thClass}>CREATED AT</TableHead>
                <TableHead className={thClass}>UPDATED AT</TableHead>
                <TableHead className="py-2 px-3" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((group, index) => (
                <TableRow
                  key={group._id}
                  className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                    onRowClick ? "cursor-pointer" : ""
                  }`}
                  onClick={() => onRowClick?.(group)}
                >
                  <TableCell className="py-3 px-3 text-[15px] lg:text-[16px] text-gray-800 align-middle">
                    {(currentPage - 1) * itemsPerPage + index + 1}
                  </TableCell>
                  <TableCell className="py-3 px-3 align-middle">
                    <div className="flex items-center gap-2">
                      <span className="text-[15px] lg:text-[16px] font-semibold text-gray-800">
                        {group.name ?? "-"}
                      </span>
                      <SystemBadge isSystem={group.isSystemGenerated} />
                    </div>
                    {group.description && (
                      <p className="text-[13px] text-gray-500 mt-0.5 line-clamp-1">
                        {group.description}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="py-3 px-3 text-gray-800 align-middle">
                    <RoleChips roles={group.roles} />
                  </TableCell>
                  <TableCell className="py-3 px-3 align-middle text-[15px] lg:text-[16px] text-gray-800 whitespace-nowrap">
                    {formatDate(group.createdAt)}
                  </TableCell>
                  <TableCell className="py-3 px-3 align-middle text-[15px] lg:text-[16px] text-gray-800 whitespace-nowrap">
                    {formatDate(group.updatedAt)}
                  </TableCell>
                  <TableCell className="py-3 px-3 align-middle">
                    {renderActions(group)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* ── CARDS (below md) ── */}
        <div className="md:hidden divide-y divide-gray-100">
          {data.map((group, index) => (
            <div
              key={group._id}
              onClick={() => onRowClick?.(group)}
              className={`px-4 py-3 active:bg-gray-50 ${
                onRowClick ? "cursor-pointer" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-gray-400">
                    #{(currentPage - 1) * itemsPerPage + index + 1}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[16px] font-semibold text-gray-800 break-words min-w-0">
                      {group.name ?? "-"}
                    </p>
                    <SystemBadge isSystem={group.isSystemGenerated} />
                  </div>
                  {group.description && (
                    <p className="text-[13px] text-gray-500 mt-0.5 line-clamp-2">
                      {group.description}
                    </p>
                  )}
                </div>
                <div className="shrink-0">{renderActions(group)}</div>
              </div>

              <div className="mt-2">
                <RoleChips roles={group.roles} max={4} />
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]">
                <div>
                  <p className="text-[#8E8E8E] uppercase">Created</p>
                  <p className="text-gray-800">{formatDate(group.createdAt)}</p>
                </div>
                <div>
                  <p className="text-[#8E8E8E] uppercase">Updated</p>
                  <p className="text-gray-800">{formatDate(group.updatedAt)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  return (
    <div className="w-full">
      {renderBody()}

      <div className="border-t border-gray-200 bg-gray-50 overflow-x-auto">
        <PaginationComponent
          currentPage={currentPage}
          totalItems={totalItems}
          pageSizeOptions={[5, 10, 20, 50]}
          showItemsInfo={true}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={handleItemsPerPageChange}
        />
      </div>

     
       <ConfirmationDialog
              open={isConfirmDialogOpen}
              onOpenChange={handleConfirmDialogClose}
              onConfirm={handleConfirmDelete}
              message={`Are you sure you want to delete customer "${groupToDelete?.name}"?`}
              isPending={isPending}
            />
    </div>
  );
};

export default UserGroupTable;