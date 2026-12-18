"use client";

import { ListCustomerApi } from "@/src/api/customer/api/getAll";
import { useDeleteCustomer } from "@/src/api/customer/hooks/delete.hook";
import { Button } from "@/src/components/ui/button";
import { Customer } from "@/src/interfaces/customer/getAll.type";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import customerIcon from "../../../public/icons/CST Managment.png"
import {
  CalendarDays,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";

import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import { ConfirmationDialog } from "../common/ConfirmationDialogue";
import NoPermission from "../common/NoPermission";
import PageHeader from "../common/PageHeader";
import { PaginationComponent } from "../common/PaginationComponent";
import SearchBar from "../common/Searchbar";
import ErrorHandling from "../Error/ErrorHandling";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { AddCustomerDialog } from "./AddCustomerDialogue";

import CustomerCardSkeleton from "./CustomerSkeletonLoading";

const STATUS_STYLE = {
  active: "bg-[#B0F5973D] text-[#0EA300] border-[#0EA300]",
  inactive: "bg-[#FEE2E240] text-[#DC2626] border-[#FCA5A5]",
};
export const formatPhone = (p?: string) =>
  !p ? "-" : p.startsWith("+") ? p : `+${p}`;
export const customerCode = (id: string) => `CUS-${id.slice(-4).toUpperCase()}`;

function ListCustomer() {
  const { canCreate, canRead, canUpdate, canDelete, isLoaded, hasAccess } =
    usePermissions(MODULES.CUSTOMER);
  const [query, setQuery] = useState("");

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // CRUD dialogs
  const [addOpen, setAddOpen] = useState(false);
  const [customerToView, setCustomerToView] = useState<Customer | null>(null);
  const [customerToEdit, setCustomerToEdit] = useState<Customer | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  // ── Read ──
  const { data, isLoading, isPlaceholderData, isError, error } = useQuery({
    queryKey: ["customerList", currentPage, pageSize, query],
    queryFn: () =>
      ListCustomerApi({
        page: currentPage,
        limit: pageSize,
        search: query,
      }),
    placeholderData: keepPreviousData,
    enabled: isLoaded && canRead,
  });

  const customers = data?.data ?? [];
  const totalCount = data?.pagination?.totalCount ?? 0;

  // Go back a page when the current one becomes empty (e.g. after delete)
  useEffect(() => {
    if (!isLoading && !isPlaceholderData && customers.length === 0 && currentPage > 1) {
      setCurrentPage((p) => p - 1);
    }
  }, [customers.length, isLoading, isPlaceholderData, currentPage]);

  // ── Delete ──
  const { mutate: DeleteCustomer, isPending } = useDeleteCustomer();

  const handleConfirmDialogClose = (open: boolean) => {
    if (!open && !isPending) setCustomerToDelete(null);
  };

  const handleConfirmDelete = () => {
    if (!customerToDelete) return;
    DeleteCustomer(
      { id: customerToDelete._id, customerName: customerToDelete.name },
      { onSuccess: () => setCustomerToDelete(null) },
    );
  };

  // Open edit / delete from the details dialog
  const editFromDetails = (c: Customer) => {
    setCustomerToView(null);
    setCustomerToEdit(c);
  };
  const deleteFromDetails = (c: Customer) => {
    setCustomerToView(null);
    setCustomerToDelete(c);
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
        title="Customer Management"
        subtitle="Manage your customers' contact details and status."
        icon={customerIcon}
        actions={
          canCreate
            ? [
                {
                  label: "Add New Customer",
                  icon: <Plus />,
                  onClick: () => setAddOpen(true),
                },
              ]
            : []
        }
      />

      {!isLoaded ? (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <CustomerCardSkeleton />
        </section>
      ) : !canRead ? (
        <div className="rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center font-poppins text-[13px] text-[#848484]">
          You do not have permission to view customers.
        </div>
      ) : (
        <>
          {/* Search */}
          <section className="rounded-[10px] bg-[#EFEFEF] px-4 py-3 sm:px-5">
            <SearchBar
              icon={Search}
              placeholder="Search by name or mobile number..."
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
              <CustomerCardSkeleton />
            </section>
          ) : customers.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center font-poppins">
              <p className="text-[12px] text-[#848484]">
                {query ? `No customers match “${query}”` : "No customers yet"}
              </p>
              {!query && canCreate && (
                <Button type="button" variant="create" onClick={() => setAddOpen(true)}>
                  <Plus className="size-4" />
                  Add New Customer
                </Button>
              )}
            </div>
          ) : (
            <section
              className={`grid grid-cols-1 gap-3 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${
                isPlaceholderData ? "opacity-60" : ""
              }`}
            >
              {customers.map((c) => (
                <article
                  key={c._id}
                  role="button"
                  tabIndex={0}
                  aria-label={`View ${c.name}`}
                  onClick={() => setCustomerToView(c)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setCustomerToView(c);
                    }
                  }}
                  className="flex min-h-[150px] min-w-0 cursor-pointer flex-col gap-[6px] rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF] pb-[13px] pl-[15px] pr-[14px] pt-[14px] font-poppins transition-colors hover:border-[#585858] focus-visible:border-[#585858] focus-visible:outline-none"
                >
                  {/* Top: code + status, name, actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-[5px]">
                      <div className="flex flex-wrap items-center gap-[6px]">
                        <span className="inline-flex h-[13px] w-fit items-center rounded-full border border-[#ACACAC] bg-[#BFBFBF40] px-2 text-[10px] leading-none text-[#585858]">
                          {c.code || customerCode(c._id)}
                        </span>
                        <span
                          className={`inline-flex rounded-full border px-2 py-[1px] text-[10px] font-medium leading-none ${
                            c.isActive ? STATUS_STYLE.active : STATUS_STYLE.inactive
                          }`}
                        >
                          {c.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <h3
                        className="truncate text-[14px] font-semibold leading-[1.3] text-black"
                        title={c.name}
                      >
                        {c.name}
                      </h3>
                    </div>

                    {/* System generated customers (e.g. walk-in) can't be edited/deleted */}
                    {!c.isSystemGenerated && (canUpdate || canDelete) && (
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
                                  variant="editicon"
                                  size="icon"
                                  aria-label={`Edit ${c.name}`}
                                  onClick={() => setCustomerToEdit(c)}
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
                                  aria-label={`Delete ${c.name}`}
                                  onClick={() => setCustomerToDelete(c)}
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
                      <Phone className="size-[13px] shrink-0" />
                      <span className="truncate">{formatPhone(c.phone)}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <MessageSquare className="mt-[1px] size-[13px] shrink-0" />
                      <span className="line-clamp-2 break-words" title={c.remark}>
                        {c.remark || "-"}
                      </span>
                    </li>
                  </ul>

                  {/* Footer */}
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#BDBDBD] pt-[6px]">
                    <p className="text-[11px] uppercase leading-[1.3] text-[#848484]">
                      Created On
                    </p>
                    <p className="flex items-center gap-1 text-[12px] font-medium text-black">
                      <CalendarDays className="size-[13px] shrink-0 text-[#848484]" />
                      {new Date(c.createdAt).toLocaleDateString("en-IN")}
                    </p>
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
      <AddCustomerDialog open={addOpen && canCreate} onOpenChange={setAddOpen} />

     

      {/* Update */}
      <AddCustomerDialog
        open={!!customerToEdit && canUpdate}
        onOpenChange={(open) => !open && setCustomerToEdit(null)}
        isEdit
        customerId={customerToEdit?._id}
        customer={customerToEdit}
      />

      {/* Delete */}
      <ConfirmationDialog
        open={!!customerToDelete && canDelete}
        onOpenChange={handleConfirmDialogClose}
        onConfirm={handleConfirmDelete}
        message={`Are you sure you want to delete customer "${customerToDelete?.name}"?`}
        isPending={isPending}
      />
    </div>
  );
}

export default ListCustomer;