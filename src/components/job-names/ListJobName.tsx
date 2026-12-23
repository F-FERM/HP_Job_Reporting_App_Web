"use client";

import { ListJobNamesApi } from "@/src/api/job-names/api/getAll";
import { useDeleteJobName } from "@/src/api/job-names/hooks/delete.hook";
import { Button } from "@/src/components/ui/button";
import { JobNames } from "@/src/interfaces/job-names/getAll.type";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import jobNameIcon from "../../../public/icons/JOB Name Managment.png";
import { CalendarDays, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import { formatAmount } from "@/src/utility/JobForm";
import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import { ConfirmationDialog } from "../common/ConfirmationDialogue";
import NoPermission from "../common/NoPermission";
import PageHeader from "../common/PageHeader";
import { PaginationComponent } from "../common/PaginationComponent";
import SearchBar from "../common/Searchbar";
import ErrorHandling from "../Error/ErrorHandling";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { AddJobNameDialog } from "./AddJobNameDialogue";

import JobNameCardSkeleton from "./JobNameSkeletonLoading";

const STATUS_STYLE = {
  active: "bg-[#B0F5973D] text-[#0EA300] border-[#0EA300]",
  inactive: "bg-[#FEE2E240] text-[#DC2626] border-[#FCA5A5]",
};

export const jobNameCode = (id: string) => `JOB-${id.slice(-4).toUpperCase()}`;

const formatJobNameAmount = (amount?: number | string) => {
  if (amount === undefined || amount === null || amount === "") return "-";
  const num = Number(amount);
  return Number.isFinite(num) ? formatAmount(num) : "-";
};

function ListJobNames() {
  const { canCreate, canRead, canUpdate, canDelete, isLoaded, hasAccess } =
    usePermissions(MODULES.JOB_NAME);
  const [query, setQuery] = useState("");

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // CRUD dialogs
  const [addOpen, setAddOpen] = useState(false);
  const [jobNameToEdit, setJobNameToEdit] = useState<JobNames | null>(null);
  const [jobNameToDelete, setJobNameToDelete] = useState<JobNames | null>(null);

  // ── Read ──
  const { data, isLoading, isPlaceholderData, isError, error } = useQuery({
    queryKey: ["jobnameList", currentPage, pageSize, query],
    queryFn: () =>
      ListJobNamesApi({
        page: currentPage,
        limit: pageSize,
        search: query,
      }),
    placeholderData: keepPreviousData,
    enabled: isLoaded && canRead,
  });

  const jobNames = data?.data ?? [];
  const totalCount = data?.pagination?.totalCount ?? 0;

  // Go back a page when the current one becomes empty (e.g. after delete)
  useEffect(() => {
    if (
      !isLoading &&
      !isPlaceholderData &&
      jobNames.length === 0 &&
      currentPage > 1
    ) {
      setCurrentPage((p) => p - 1);
    }
  }, [jobNames.length, isLoading, isPlaceholderData, currentPage]);

  // ── Delete ──
  const { mutate: DeleteJobName, isPending } = useDeleteJobName();

  const handleConfirmDialogClose = (open: boolean) => {
    if (!open && !isPending) setJobNameToDelete(null);
  };

  const handleConfirmDelete = () => {
    if (!jobNameToDelete) return;
    DeleteJobName(
      { id: jobNameToDelete._id, jobName: jobNameToDelete.name },
      { onSuccess: () => setJobNameToDelete(null) },
    );
  };

  if (isLoaded && !hasAccess) {
    return <NoPermission />;
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center">
        <ErrorHandling message={(error as Error)?.message} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 lg:px-2">
      <PageHeader
        title="Job Name Management"
        subtitle="Manage your job names and their status."
        icon={jobNameIcon}
        actions={
          canCreate
            ? [
                {
                  label: "Add New Job Name",
                  icon: <Plus />,
                  onClick: () => setAddOpen(true),
                },
              ]
            : []
        }
      />

      {!isLoaded ? (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <JobNameCardSkeleton />
        </section>
      ) : !canRead ? (
        <div className="rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center font-poppins text-[13px] text-[#848484]">
          You do not have permission to view job names.
        </div>
      ) : (
        <>
          {/* Search */}
          <section className="rounded-[10px] bg-[#EFEFEF] px-4 py-3 sm:px-5">
            <SearchBar
              icon={Search}
              placeholder="Search by job name..."
              value={query}
              onSearch={(v) => {
                setQuery(v.trim());
                setCurrentPage(1);
              }}
              className="w-full max-w-none sm:w-[321px]"
            />
          </section>

          {/* Cards */}
          {isLoading ? (
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <JobNameCardSkeleton />
            </section>
          ) : jobNames.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center font-poppins">
              <p className="text-[12px] text-[#848484]">
                {query ? `No job names match “${query}”` : "No job names yet"}
              </p>
              {!query && canCreate && (
                <Button
                  type="button"
                  variant="create"
                  onClick={() => setAddOpen(true)}
                >
                  <Plus className="size-4" />
                  Add New Job Name
                </Button>
              )}
            </div>
          ) : (
            <section
              className={`grid grid-cols-1 gap-3 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${
                isPlaceholderData ? "opacity-60" : ""
              }`}
            >
              {jobNames.map((j) => (
                <article
                  key={j._id}
                  className="flex min-h-[110px] min-w-0 flex-col gap-[6px] rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF] pb-[13px] pl-[15px] pr-[14px] pt-[14px] font-poppins transition-colors hover:border-[#585858]"
                >
                  {/* Top: code + status, name, actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-[5px]">
                      <div className="flex flex-wrap items-center gap-[6px]">
                        <span className="inline-flex h-[13px] w-fit items-center rounded-full border border-[#ACACAC] bg-[#BFBFBF40] px-2 text-[10px] leading-none text-[#585858]">
                          {j.code?.trim() || jobNameCode(j._id)}
                        </span>
                        <span
                          className={`inline-flex rounded-full border px-2 py-[1px] text-[10px] font-medium leading-none ${
                            j.isActive ? STATUS_STYLE.active : STATUS_STYLE.inactive
                          }`}
                        >
                          {j.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <h3
                        className="truncate text-[14px] font-semibold leading-[1.3] text-black"
                        title={j.name}
                      >
                        {j.name}
                      </h3>
                    </div>

                    {/* System generated job names can't be edited/deleted */}
                    {!j.isSystemGenerated && (canUpdate || canDelete) && (
                      <div className="flex shrink-0 items-center gap-1">
                        {canUpdate && (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  type="button"
                                  variant="editicon"
                                  size="icon"
                                  aria-label={`Edit ${j.name}`}
                                  onClick={() => setJobNameToEdit(j)}
                                >
                                  <Pencil className="size-4" />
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
                                  variant="deleteicon"
                                  aria-label={`Delete ${j.name}`}
                                  onClick={() => setJobNameToDelete(j)}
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

                  {/* Amount & Footer */}
                  <div className="mt-auto flex flex-col gap-[6px] border-t border-[#BDBDBD] pt-[6px]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] uppercase leading-[1.3] text-[#848484]">
                        Amount
                      </p>
                      <p className="text-[12px] font-medium text-black">
                        {formatJobNameAmount(j.amount)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-[#D5D5D5] pt-[6px]">
                      <p className="text-[11px] uppercase leading-[1.3] text-[#848484]">
                        Created On
                      </p>
                      <p className="flex items-center gap-1 text-[12px] font-medium text-black">
                        <CalendarDays className="size-[13px] shrink-0 text-[#848484]" />
                        {new Date(j.createdAt).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          )}

          {totalCount > 0 && (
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
          )}
        </>
      )}

      {/* Create */}
      <AddJobNameDialog open={addOpen && canCreate} onOpenChange={setAddOpen} />

      {/* Update */}
      <AddJobNameDialog
        open={!!jobNameToEdit && canUpdate}
        onOpenChange={(open) => !open && setJobNameToEdit(null)}
        isEdit
        jobNameId={jobNameToEdit?._id}
        jobName={jobNameToEdit}
      />

      {/* Delete */}
      <ConfirmationDialog
        open={!!jobNameToDelete && canDelete}
        onOpenChange={handleConfirmDialogClose}
        onConfirm={handleConfirmDelete}
        message={`Are you sure you want to delete job name "${jobNameToDelete?.name}"?`}
        isPending={isPending}
      />
    </div>
  );
}

export default ListJobNames;