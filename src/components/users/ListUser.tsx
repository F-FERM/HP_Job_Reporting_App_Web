"use client";


import { Button } from "@/src/components/ui/button";
import { User } from "@/src/interfaces/user/getAll.type";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  Mail,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { useState } from "react";

import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import { ConfirmationDialog } from "../common/ConfirmationDialogue";
import NoPermission from "../common/NoPermission";
import PageHeader from "../common/PageHeader";
import { PaginationComponent } from "../common/PaginationComponent";
import SearchBar from "../common/Searchbar";
import ErrorHandling from "../Error/ErrorHandling";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import AddUser from "./AddUser";
import { AddUserDialog } from "./AddUserDialogue";
import UserCardSkeleton from "./UserSkeletonLoading";
import { ListUserApi } from "@/src/api/users/api/getAll";
import { useDeleteUser } from "@/src/api/users/hooks/delete.hook";
import customerIcon from "../../../public/icons/userr.png"
const STATUS_STYLE = {
  active: "bg-[#B0F5973D] text-[#0EA300] border-[#0EA300]",
  inactive: "bg-[#FEE2E240] text-[#DC2626] border-[#FCA5A5]",
};

const userCode = (id: string) => `USR-${id.slice(-4).toUpperCase()}`;

function UserPage() {
  const { canCreate, canRead, canUpdate, canDelete, isLoaded, hasAccess } =
    usePermissions(MODULES.USER);
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // delete confirmation
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["userList", currentPage, pageSize, query],
    queryFn: () =>
      ListUserApi({
        page: currentPage,
        limit: pageSize,
        search: query,
      }),
    enabled: isLoaded && canRead,
  });

  const users = data?.data ?? [];
  const totalCount = data?.pagination?.totalCount ?? 0;

  const { mutate: DeleteUser, isPending } = useDeleteUser();

  const handleConfirmDialogClose = (open: boolean) => {
    if (!open && !isPending) setUserToDelete(null);
  };

  const handleConfirmDelete = () => {
    if (!userToDelete) return;
    DeleteUser(
      { id: userToDelete._id, userName: userToDelete.name },
      { onSuccess: () => setUserToDelete(null) },
    );
  };

  if (isLoaded && !hasAccess) {
    return <NoPermission />;
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center">
        <ErrorHandling message={error.message} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 lg:px-2">
      <PageHeader
        title="User Management"
        subtitle="Manage your users, their roles and status."
        icon={customerIcon}
        actions={
          canCreate
            ? [
                {
                  label: "Add New User",
                  icon: <Plus />,
                  onClick: () => setAddOpen(true),
                },
              ]
            : []
        }
      />

      {!isLoaded ? (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <UserCardSkeleton />
        </section>
      ) : !canRead ? (
        <div className="rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center font-poppins text-[13px] text-[#848484]">
          You do not have permission to view users.
        </div>
      ) : (
        <>
          {/* Search */}
          <section className="rounded-[10px] bg-[#EFEFEF] px-4 py-3 sm:px-5">
            <SearchBar
              icon={Search}
              placeholder="Search by name, username or email..."
              value={query}
              onSearch={(v) => {
                setQuery(v);
                setCurrentPage(1);
              }}
              className="w-full max-w-none sm:w-[321px]"
            />
          </section>

          {/* Cards */}
          {isLoading ? (
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <UserCardSkeleton />
            </section>
          ) : users.length === 0 ? (
            <div className="rounded-[10px] bg-[#EFEFEF] py-12 text-center font-poppins text-[12px] text-[#848484]">
              No users found
            </div>
          ) : (
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {users.map((u) => (
                <article
                  key={u._id}
                  className="flex min-h-[170px] min-w-0 flex-col gap-[6px] rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF] pb-[13px] pl-[15px] pr-[14px] pt-[14px] font-poppins"
                >
                  {/* Top: code + status, name, actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-[5px]">
                      <div className="flex flex-wrap items-center gap-[6px]">
                        <span className="inline-flex h-[13px] w-fit items-center rounded-full border border-[#ACACAC] bg-[#BFBFBF40] px-2 text-[10px] leading-none text-[#585858]">
                          {userCode(u._id)}
                        </span>
                        <span
                          className={`inline-flex rounded-full border px-2 py-[1px] text-[10px] font-medium leading-none ${
                            u.isActive ? STATUS_STYLE.active : STATUS_STYLE.inactive
                          }`}
                        >
                          {u.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <h3
                        className="truncate text-[14px] font-semibold leading-[1.3] text-black"
                        title={u.name}
                      >
                        {u.name}
                      </h3>
                    </div>

                    {/* System generated users can't be edited/deleted */}
                    {!u.isSystemGenerated && (canUpdate || canDelete) && (
                      <div className="flex shrink-0 items-center gap-1">
                        {canUpdate && <AddUser isEdit id={u._id} />}

                        {canDelete && (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  type="button"
                                  aria-label="Delete"
                                  variant="deleteicon"
                                  onClick={() => setUserToDelete(u)}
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
                    <li className="flex items-center gap-2">
                      <UserRound className="size-[13px] shrink-0" />
                      <span className="truncate" title={u.username}>
                        {u.username || "-"}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Mail className="size-[13px] shrink-0" />
                      <span className="truncate" title={u.email}>
                        {u.email || "-"}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="size-[13px] shrink-0" />
                      <span className="truncate" title={u.privilegeId?.name}>
                        {u.privilegeId?.name || "-"}
                      </span>
                    </li>
                  </ul>

                  {/* Footer */}
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#BDBDBD] pt-[6px] text-[12px]">
                    <p className="text-[11px] uppercase leading-[1.3] text-[#848484]">
                      Created On
                    </p>
                    <p className="flex items-center gap-1 text-[12px] font-medium text-black">
                      <CalendarDays className="size-[13px] shrink-0 text-[#848484]" />
                      {new Date(u.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                </article>
              ))}
            </section>
          )}

          <PaginationComponent
            currentPage={currentPage}
            totalItems={totalCount}
            pageSizeOptions={[6, 12, 24, 48]}
            showItemsInfo
            itemsPerPage={pageSize}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </>
      )}

      <AddUserDialog open={addOpen && canCreate} onOpenChange={setAddOpen} />

      <ConfirmationDialog
        open={!!userToDelete && canDelete}
        onOpenChange={handleConfirmDialogClose}
        onConfirm={handleConfirmDelete}
        message={`Are you sure you want to delete user "${userToDelete?.name}"?`}
        isPending={isPending}
      />
    </div>
  );
}

export default UserPage;