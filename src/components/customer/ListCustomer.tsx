"use client";


import { Button } from "@/src/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,

  TableEmpty,

  TableHead,
  TableHeader,
  TableRow,
} from "@/src/components/ui/table";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { Eye, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import customerIcon from "../../../public/logo/logo.png";

import ErrorHandling from "../Error/ErrorHandling";

import AddCustomer from "./AddCustomer";

import { ListCustomerApi } from "@/src/api/customer/api/getAll";
import { useDeleteCustomer } from "@/src/api/customer/hooks/delete.hook";
import { Customer } from "@/src/interfaces/customer/getAll.type";
import CustomerTableSkeleton from "./CustomerSkeletonLoading";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import PageHeader from "../common/PageHeader";
import SearchBar from "../common/Searchbar";
import { PaginationComponent } from "../common/PaginationComponent";
import { AddCustomerDialog } from "./AddCustomerDialogue";
import { ConfirmationDialog } from "../common/ConfirmationDialogue";

const STATUS_STYLE = {
  active: "bg-[#B0F5973D] text-[#0EA300] border-[#0EA300]",
  inactive: "bg-[#FEE2E240] text-[#DC2626] border-[#FCA5A5]",
};

function CustomerPage() {
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [customerToView, setCustomerToView] = useState<Customer | null>(null);

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  // delete confirmation
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(
    null,
  );

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["customerList", currentPage, pageSize, query],
    queryFn: () =>
      ListCustomerApi({
        page: currentPage,
        limit: pageSize,
        search: query,
      }),
  });

  const customers = data?.data ?? [];
  const totalCount = data?.pagination?.totalCount ?? 0;

  const { mutate: DeleteCustomer, isPending } = useDeleteCustomer();

  const activeCount = customers.filter((c) => c.isActive).length;
  const inactiveCount = customers.length - activeCount;

 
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
        title="Customer Management"
        subtitle="Manage your customers' contact details and status."
        icon={customerIcon}
        actions={[
          {
            label: "Add New Customer",
            icon: <Plus />,
            onClick: () => setAddOpen(true),
          },
        ]}
      />

    

      {/* Search */}
      <section className="flex flex-col gap-3 rounded-[10px] bg-[#EFEFEF] px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <SearchBar
          icon={Search}
          placeholder="Search by name or mobile number..."
          value={query}
          onSearch={(v) => {
            setQuery(v);
            setCurrentPage(1);
          }}
          className="w-full max-w-none lg:w-[321px] lg:flex-none"
        />
      </section>

      {/* Table */}
      <div className="w-full overflow-x-auto">
        <Table className="min-w-[800px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Customer Info</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created On</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <CustomerTableSkeleton />
            ) : customers.length === 0 ? (
              <TableEmpty colSpan={5}>No customers found</TableEmpty>
            ) : (
              customers.map((c) => (
                <TableRow key={c._id}>
                  <TableCell className="min-w-[180px] max-w-[260px]">
                    <p className="whitespace-normal break-words" title={c.name}>
                      {c.name}
                    </p>
                    {c.address && (
                      <p
                        className="whitespace-normal break-words text-[10px] text-[#848484]"
                        title={c.address}
                      >
                        {c.address}
                      </p>
                    )}
                  </TableCell>

                  <TableCell>
                    <p>{c.phone || "-"}</p>
                    {c.email && (
                      <p
                        className="truncate text-[10px] text-[#848484]"
                        title={c.email}
                      >
                        {c.email}
                      </p>
                    )}
                  </TableCell>

                  <TableCell>
                    <span
                      className={`inline-flex rounded-full border px-2 py-[2px] text-[10px] font-medium ${
                        c.isActive ? STATUS_STYLE.active : STATUS_STYLE.inactive
                      }`}
                    >
                      {c.isActive ? "Active" : "Inactive"}
                    </span>
                  </TableCell>

                  <TableCell>
                    {new Date(c.createdAt).toLocaleDateString("en-IN")}
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center justify-center gap-2">
                      <Button
                        type="button"
                        aria-label="View"
                        variant="viewicon"
                        onClick={() => setCustomerToView(c)}
                      >
                        <Eye className="size-4" />
                      </Button>

                      <AddCustomer isEdit id={c._id} />

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              type="button"
                              aria-label="Delete"
                              variant="deleteicon"
                              onClick={() => setCustomerToDelete(c)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          }
                        />
                        <TooltipContent>Delete</TooltipContent>
                      </Tooltip>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <PaginationComponent
        currentPage={currentPage}
        totalItems={totalCount}
        pageSizeOptions={[5, 10, 20, 50]}
        showItemsInfo
        itemsPerPage={pageSize}
        onPageChange={setCurrentPage}
        onItemsPerPageChange={(size) => {
          setPageSize(size);
          setCurrentPage(1);
        }}
      />

      <AddCustomerDialog open={addOpen} onOpenChange={setAddOpen} />

      <ConfirmationDialog
        open={!!customerToDelete}
        onOpenChange={handleConfirmDialogClose}
        onConfirm={handleConfirmDelete}
        message={`Are you sure you want to delete customer "${customerToDelete?.name}"?`}
        isPending={isPending}
      />

      
    </div>
  );
}

export default CustomerPage;