"use client";

import { ListJobFormApi } from "@/src/api/job-form/api/getAll";
import { ListUserApi } from "@/src/api/users/api/getAll";
import { useDeleteJobForm } from "@/src/api/job-form/hooks/delete.hook";
import { Button } from "@/src/components/ui/button";
import { JobForm } from "@/src/interfaces/job-form/getAll.type";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { ReactNode, startTransition, useEffect, useMemo, useState } from "react";
import jobFormIcon from "../../../public/icons/JOB Managment.png";

import { MODULES, useAuthSession, usePermissions } from "@/src/hooks/usePermissions";
import { ConfirmationDialog } from "../common/ConfirmationDialogue";
import NoPermission from "../common/NoPermission";
import PageHeader from "../common/PageHeader";
import { PaginationComponent } from "../common/PaginationComponent";
import SearchBar from "../common/Searchbar";
import ErrorHandling from "../Error/ErrorHandling";
import { FilterSelect } from "../form/FilterSelect";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { AddJobFormDialog } from "./AddJobFormDialogue";
import JobFormCardSkeleton from "./JobFormSkeletonLoading";
import {
  customerDisplayOf,
  formatAmount,
  grandTotalOf,
  itemName,
  jobLabelOf,
  savedItemFigures,
} from "../../utility/JobForm";

// kept so existing imports of formatAmount from this file still work
export { formatAmount };

const MAX_VISIBLE_ITEMS = 3;
const EDIT_LOCK_MS = 24 * 60 * 60 * 1000;
const USER_OPTIONS_LIMIT = 100;
const SUPER_ADMIN_ROLES = new Set([
  "admin",
  "super_admin",
  "super-admin",
  "superadmin",
  "super admin",
]);

function useDebounce<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const isJobEditLocked = (job: JobForm, nowMs: number | null) => {
  if (nowMs === null) return false;
  const submitted = job.submittedAt || job.createdAt;
  if (!submitted) return false;
  const submittedMs = new Date(submitted).getTime();
  if (Number.isNaN(submittedMs)) return false;
  return nowMs - submittedMs >= EDIT_LOCK_MS;
};

const formatDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString("en-IN") : "-";

function DetailItem({ label, value }: { label: string; value?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-[2px]">
      <p className="text-[10px] uppercase leading-[1.3] text-[#848484]">
        {label}
      </p>
      <p
        className="truncate text-[12px] leading-[1.3] text-[#6B6B6B]"
        title={typeof value === "string" ? value : undefined}
      >
        {value || "-"}
      </p>
    </div>
  );
}

function ListJobForms() {
  const { canCreate, canRead, canUpdate, canDelete, isLoaded, isAdmin, hasAccess } =
    usePermissions(MODULES.JOB_ENTRY_FORM);
  const session = useAuthSession();
  const isSuperAdmin =
    isAdmin ||
    session.roles.some(
      (role) =>
        typeof role === "string" &&
        SUPER_ADMIN_ROLES.has(role.trim().toLowerCase()),
    );
  const canEditJob = canUpdate || isSuperAdmin;
  const canDeleteJob = canDelete || isSuperAdmin;

  const [query, setQuery] = useState("");
  const [userId, setUserId] = useState("");
  const [selectedUserOption, setSelectedUserOption] = useState<{
    label: string;
    value: string;
  } | null>(null);
  const [userSearch, setUserSearch] = useState("");
  const debUserSearch = useDebounce(userSearch.trim());
  const router = useRouter();

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // CRUD dialogs
  const [addOpen, setAddOpen] = useState(false);
  const [jobToEdit, setJobToEdit] = useState<JobForm | null>(null);
  const [jobToDelete, setJobToDelete] = useState<JobForm | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const updateNow = () =>
      startTransition(() => {
        setNowMs(Date.now());
      });
    updateNow();
    const id = window.setInterval(updateNow, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const effectiveUserId = isSuperAdmin && userId ? userId : undefined;

  const { data: usersRes } = useQuery({
    queryKey: ["jobFormUserOptions", debUserSearch],
    queryFn: () =>
      ListUserApi({ page: 1, limit: USER_OPTIONS_LIMIT, search: debUserSearch }),
    enabled: isLoaded && canRead && isSuperAdmin,
    placeholderData: keepPreviousData,
    retry: false,
  });

  const userOptions = useMemo(() => {
    const options = (usersRes?.data ?? []).map((u) => ({
      label: u.name || u.username,
      value: u._id,
    }));
    if (
      selectedUserOption &&
      !options.some((opt) => opt.value === selectedUserOption.value)
    ) {
      return [selectedUserOption, ...options];
    }
    return options;
  }, [usersRes, selectedUserOption]);

  // ── Read ──
  const { data, isLoading, isPlaceholderData, isError, error } = useQuery({
    queryKey: ["jobformList", currentPage, pageSize, query, effectiveUserId],
    queryFn: () =>
      ListJobFormApi({
        page: currentPage,
        limit: pageSize,
        search: query,
        userId: effectiveUserId,
      }),
    placeholderData: keepPreviousData,
    enabled: isLoaded && canRead,
  });

  const jobs = data?.data ?? [];
  const totalCount = data?.pagination?.totalCount ?? 0;

  // Go back a page when the current one becomes empty (e.g. after delete)
  useEffect(() => {
    if (
      !isLoading &&
      !isPlaceholderData &&
      jobs.length === 0 &&
      currentPage > 1
    ) {
      setCurrentPage((p) => p - 1);
    }
  }, [jobs.length, isLoading, isPlaceholderData, currentPage]);

  // ── Delete ──
  const { mutate: DeleteJobForm, isPending } = useDeleteJobForm();

  const handleConfirmDialogClose = (open: boolean) => {
    if (!open && !isPending) setJobToDelete(null);
  };

  const handleConfirmDelete = () => {
    if (!jobToDelete) return;
    DeleteJobForm(
      { id: jobToDelete._id, job: jobLabelOf(jobToDelete) },
      { onSuccess: () => setJobToDelete(null) },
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
        title="Job Management"
        subtitle="Create and track jobs with their customer, location and amount."
        icon={jobFormIcon}
        actions={
          canCreate
            ? [
                {
                  label: "Add New Job",
                  icon: <Plus />,
                  onClick: () => setAddOpen(true),
                },
              ]
            : []
        }
      />

      {!isLoaded ? (
        <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          <JobFormCardSkeleton />
        </section>
      ) : !canRead ? (
        <div className="rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center font-poppins text-[13px] text-[#848484]">
          You do not have permission to view jobs.
        </div>
      ) : (
        <>
          {/* Search & Super Admin User Filter */}
          <section className="flex flex-col gap-3 rounded-[10px] bg-[#EFEFEF] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <SearchBar
              icon={Search}
              placeholder="Search by job card no, customer or LPO number..."
              value={query}
              onSearch={(v) => {
                setQuery(v.trim());
                setCurrentPage(1);
              }}
              className="w-full max-w-none sm:w-[321px]"
            />

            {isSuperAdmin && (
              <div className="w-full sm:w-[240px]">
                <FilterSelect
                  id="job-list-user-filter"
                  compact
                  placeholder="All users"
                  options={userOptions}
                  value={userId}
                  onChange={(val) => {
                    setUserId(val);
                    setSelectedUserOption(
                      val
                        ? (userOptions.find((opt) => opt.value === val) ?? null)
                        : null,
                    );
                    setCurrentPage(1);
                  }}
                  setSearch={setUserSearch}
                />
              </div>
            )}
          </section>

          {/* Cards */}
          {isLoading ? (
            <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              <JobFormCardSkeleton />
            </section>
          ) : jobs.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center font-poppins">
              <p className="text-[12px] text-[#848484]">
                {query
                  ? `No jobs match “${query}”`
                  : effectiveUserId
                    ? "No jobs found for the selected user"
                    : "No jobs yet"}
              </p>
              {!query && !effectiveUserId && canCreate && (
                <Button
                  type="button"
                  variant="create"
                  onClick={() => setAddOpen(true)}
                >
                  <Plus className="size-4" />
                  Add New Job
                </Button>
              )}
            </div>
          ) : (
            <section
              className={`grid grid-cols-1 gap-3 transition-opacity md:grid-cols-2 xl:grid-cols-3 ${
                isPlaceholderData ? "opacity-60" : ""
              }`}
            >
              {jobs.map((j) => {
                const items = j.items ?? [];
                const visibleItems = items.slice(0, MAX_VISIBLE_ITEMS);
                const hiddenCount = items.length - visibleItems.length;
                const customerDisplay = customerDisplayOf(j) || "-";
                const locationName =
                  j.locationNameSnapshot || j.locationId?.name || "-";
                const lpoNumbers =
                  j.lpoNumber?.trim() ||
                  Array.from(
                    new Set(items.map((it) => it.lpoNumber).filter(Boolean)),
                  ).join(", ");
                const imageUrl = j.hardCopyImageUrls?.[0];
                const editLocked = !isSuperAdmin && isJobEditLocked(j, nowMs);
                const label = jobLabelOf(j);

                return (
                  <article
                    key={j._id}
                    className="flex min-h-[220px] min-w-0 flex-col gap-[8px] rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF] pb-[13px] pl-[15px] pr-[14px] pt-[14px] font-poppins transition-colors hover:border-[#585858]"
                  >
                    {/* Top: date + item count, customer, actions */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-col gap-[5px]">
                        <div className="flex flex-wrap items-center gap-[6px]">
                          <span className="inline-flex items-center gap-1 text-[10px] leading-none text-[#848484]">
                            <CalendarDays className="size-[11px] shrink-0" />
                            {formatDate(j.date)}
                          </span>
                          <span className="inline-flex h-[15px] items-center rounded-full border border-[#ACACAC] bg-[#BFBFBF40] px-2 text-[10px] leading-none text-[#585858]">
                            {items.length} {items.length === 1 ? "item" : "items"}
                          </span>
                        </div>
                        <h3
                          className="truncate text-[14px] font-semibold leading-[1.3] text-black"
                          title={customerDisplay}
                        >
                          {customerDisplay}
                        </h3>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {canRead && (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  type="button"
                                  variant="editicon"
                                  size="icon"
                                  aria-label={`View ${label}`}
                                  onClick={() =>
                                    router.push(
                                      `/job-reporting/job-entry/${j._id}`,
                                    )
                                  }
                                >
                                  <Eye className="size-4" />
                                </Button>
                              }
                            />
                            <TooltipContent>View</TooltipContent>
                          </Tooltip>
                        )}

                        {/* System generated jobs can't be edited/deleted */}
                        {!j.isSystemGenerated && (
                          <>
                            {canEditJob && (
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <Button
                                      type="button"
                                      variant="editicon"
                                      size="icon"
                                      aria-label={`Edit ${label}`}
                                      onClick={() => setJobToEdit(j)}
                                    >
                                      <Pencil className="size-4" />
                                    </Button>
                                  }
                                />
                                <TooltipContent>
                                  {editLocked
                                    ? "Edit (Only LPO number can be edited after 24 hours)"
                                    : "Edit"}
                                </TooltipContent>
                              </Tooltip>
                            )}

                            {canDeleteJob && (
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <span
                                      tabIndex={editLocked ? 0 : undefined}
                                      className={
                                        editLocked
                                          ? "inline-flex cursor-not-allowed"
                                          : "inline-flex"
                                      }
                                    >
                                      <Button
                                        type="button"
                                        variant="deleteicon"
                                        aria-label={`Delete ${label}`}
                                        disabled={editLocked}
                                        onClick={() => {
                                          if (!editLocked) setJobToDelete(j);
                                        }}
                                      >
                                        <Trash2 className="size-4" />
                                      </Button>
                                    </span>
                                  }
                                />
                                <TooltipContent>
                                  {editLocked
                                    ? "Deleting disabled 24 hours after submission"
                                    : "Delete"}
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* Items preview: card no / code + job name + total */}
                    {items.length > 0 && (
                      <ul className="flex flex-col gap-[6px]">
                        {visibleItems.map((it, idx) => {
                          const itemCode =
                            it.jobCardNumber || it.jobCode || it.winNumber;
                          return (
                            <li
                              key={`${itemCode ?? "item"}-${idx}`}
                              className="flex min-w-0 items-center gap-2"
                            >
                              {itemCode && (
                                <span className="inline-flex h-[18px] max-w-[45%] shrink-0 items-center rounded-full border border-[#ACACAC] bg-[#BFBFBF40] px-2 text-[10px] leading-none text-[#585858]">
                                  <span className="truncate">{itemCode}</span>
                                </span>
                              )}
                              <span
                                className="min-w-0 flex-1 truncate text-[12px] text-[#6B6B6B]"
                                title={itemName(it)}
                              >
                                {itemName(it) || "-"}
                              </span>
                              <span className="shrink-0 text-[12px] font-medium text-black">
                                {formatAmount(savedItemFigures(it).total)}
                              </span>
                            </li>
                          );
                        })}
                        {hiddenCount > 0 && (
                          <li
                            className="text-[11px] text-[#848484]"
                            title={items
                              .slice(MAX_VISIBLE_ITEMS)
                              .map((it) => it.jobCardNumber || it.jobCode)
                              .filter(Boolean)
                              .join(", ")}
                          >
                            +{hiddenCount} more{" "}
                            {hiddenCount === 1 ? "item" : "items"}
                          </li>
                        )}
                      </ul>
                    )}

                    {/* Details */}
                    <div className="grid grid-cols-2 gap-x-3 gap-y-[8px] border-t border-[#BDBDBD] pt-[8px]">
                      <DetailItem label="Location" value={locationName} />
                      <DetailItem
                        label="Book Serial No"
                        value={j.serialNo || j.bookSerialNo}
                      />
                      <div className="col-span-2 min-w-0">
                        <DetailItem label="LPO No" value={lpoNumbers} />
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="mt-auto flex items-end justify-between gap-2 border-t border-[#BDBDBD] pt-[6px]">
                      <div className="flex min-w-0 flex-col">
                        <p className="text-[10px] uppercase leading-[1.3] text-[#848484]">
                          Grand Total
                        </p>
                        <p className="truncate text-[14px] font-semibold leading-[1.3] text-black">
                          {formatAmount(grandTotalOf(j))}
                        </p>
                      </div>

                      {imageUrl && (
                        <a
                          href={imageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 py-1 text-[11px] font-medium text-[#585858] underline-offset-2 hover:underline"
                        >
                          <ExternalLink className="size-[13px]" />
                          Hard copy
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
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
      <AddJobFormDialog open={addOpen && canCreate} onOpenChange={setAddOpen} />

      {/* Update */}
      <AddJobFormDialog
        open={!!jobToEdit && canEditJob}
        onOpenChange={(open) => !open && setJobToEdit(null)}
        isEdit
        jobFormId={jobToEdit?._id}
        jobForm={jobToEdit}
      />

      {/* Delete */}
      <ConfirmationDialog
        open={!!jobToDelete && canDeleteJob}
        onOpenChange={handleConfirmDialogClose}
        onConfirm={handleConfirmDelete}
        message={`Are you sure you want to delete job "${
          jobToDelete ? jobLabelOf(jobToDelete) : ""
        }"?`}
        isPending={isPending}
      />
    </div>
  );
}

export default ListJobForms;