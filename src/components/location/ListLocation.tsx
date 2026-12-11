"use client";


import { Button } from "@/src/components/ui/button";
// `Location` clashes with the browser's global Location type, so alias it
import { Location as LocationItem } from "@/src/interfaces/locations/getAll.type";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import locationIcon from "../../../public/icons/Location Managment.png";
import { CalendarDays, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import { ConfirmationDialog } from "../common/ConfirmationDialogue";
import NoPermission from "../common/NoPermission";
import PageHeader from "../common/PageHeader";
import { PaginationComponent } from "../common/PaginationComponent";
import SearchBar from "../common/Searchbar";
import ErrorHandling from "../Error/ErrorHandling";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { AddLocationDialog } from "./AddLocationDialogue";
import { ListLocationApi } from "@/src/api/location/api/getAll";
import { useDeleteLocation } from "@/src/api/location/hooks/delete.hook";
import LocationCardSkeleton from "./LocationSkeletonLoading";


const STATUS_STYLE = {
  active: "bg-[#B0F5973D] text-[#0EA300] border-[#0EA300]",
  inactive: "bg-[#FEE2E240] text-[#DC2626] border-[#FCA5A5]",
};

export const locationCode = (id: string) => `LOC-${id.slice(-4).toUpperCase()}`;

function ListLocations() {
  const { canCreate, canRead, canUpdate, canDelete, isLoaded, hasAccess } =
    usePermissions(MODULES.LOCATION);
  const [query, setQuery] = useState("");

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // CRUD dialogs
  const [addOpen, setAddOpen] = useState(false);
  const [locationToEdit, setLocationToEdit] = useState<LocationItem | null>(
    null,
  );
  const [locationToDelete, setLocationToDelete] =
    useState<LocationItem | null>(null);

  // ── Read ──
  const { data, isLoading, isPlaceholderData, isError, error } = useQuery({
    queryKey: ["locationList", currentPage, pageSize, query],
    queryFn: () =>
      ListLocationApi({
        page: currentPage,
        limit: pageSize,
        search: query,
      }),
    placeholderData: keepPreviousData,
    enabled: isLoaded && canRead,
  });

  const locations = data?.data ?? [];
  const totalCount = data?.pagination?.totalCount ?? 0;

  // Go back a page when the current one becomes empty (e.g. after delete)
  useEffect(() => {
    if (
      !isLoading &&
      !isPlaceholderData &&
      locations.length === 0 &&
      currentPage > 1
    ) {
      setCurrentPage((p) => p - 1);
    }
  }, [locations.length, isLoading, isPlaceholderData, currentPage]);

  // ── Delete ──
  const { mutate: DeleteLocation, isPending } = useDeleteLocation();

  const handleConfirmDialogClose = (open: boolean) => {
    if (!open && !isPending) setLocationToDelete(null);
  };

  const handleConfirmDelete = () => {
    if (!locationToDelete) return;
    DeleteLocation(
      { id: locationToDelete._id, locationName: locationToDelete.name },
      { onSuccess: () => setLocationToDelete(null) },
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
        title="Location Management"
        subtitle="Manage your locations and their status."
        icon={locationIcon}
        actions={
          canCreate
            ? [
                {
                  label: "Add New Location",
                  icon: <Plus />,
                  onClick: () => setAddOpen(true),
                },
              ]
            : []
        }
      />

      {!isLoaded ? (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <LocationCardSkeleton />
        </section>
      ) : !canRead ? (
        <div className="rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center font-poppins text-[13px] text-[#848484]">
          You do not have permission to view locations.
        </div>
      ) : (
        <>
          {/* Search */}
          <section className="rounded-[10px] bg-[#EFEFEF] px-4 py-3 sm:px-5">
            <SearchBar
              icon={Search}
              placeholder="Search by location name..."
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
              <LocationCardSkeleton />
            </section>
          ) : locations.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center font-poppins">
              <p className="text-[12px] text-[#848484]">
                {query ? `No locations match “${query}”` : "No locations yet"}
              </p>
              {!query && canCreate && (
                <Button
                  type="button"
                  variant="create"
                  onClick={() => setAddOpen(true)}
                >
                  <Plus className="size-4" />
                  Add New Location
                </Button>
              )}
            </div>
          ) : (
            <section
              className={`grid grid-cols-1 gap-3 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${
                isPlaceholderData ? "opacity-60" : ""
              }`}
            >
              {locations.map((l) => (
                <article
                  key={l._id}
                  className="flex min-h-[110px] min-w-0 flex-col gap-[6px] rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF] pb-[13px] pl-[15px] pr-[14px] pt-[14px] font-poppins transition-colors hover:border-[#585858]"
                >
                  {/* Top: code + status, name, actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-[5px]">
                      <div className="flex flex-wrap items-center gap-[6px]">
                        <span className="inline-flex h-[13px] w-fit items-center rounded-full border border-[#ACACAC] bg-[#BFBFBF40] px-2 text-[10px] leading-none text-[#585858]">
                          {locationCode(l._id)}
                        </span>
                        <span
                          className={`inline-flex rounded-full border px-2 py-[1px] text-[10px] font-medium leading-none ${
                            l.isActive ? STATUS_STYLE.active : STATUS_STYLE.inactive
                          }`}
                        >
                          {l.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <h3
                        className="truncate text-[14px] font-semibold leading-[1.3] text-black"
                        title={l.name}
                      >
                        {l.name}
                      </h3>
                    </div>

                    {/* System generated locations can't be edited/deleted */}
                    {!l.isSystemGenerated && (canUpdate || canDelete) && (
                      <div className="flex shrink-0 items-center gap-1">
                        {canUpdate && (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  type="button"
                                  variant="editicon"
                                  size="icon"
                                  aria-label={`Edit ${l.name}`}
                                  onClick={() => setLocationToEdit(l)}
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
                                  aria-label={`Delete ${l.name}`}
                                  onClick={() => setLocationToDelete(l)}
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

                  {/* Footer */}
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#BDBDBD] pt-[6px]">
                    <p className="text-[11px] uppercase leading-[1.3] text-[#848484]">
                      Created On
                    </p>
                    <p className="flex items-center gap-1 text-[12px] font-medium text-black">
                      <CalendarDays className="size-[13px] shrink-0 text-[#848484]" />
                      {new Date(l.createdAt).toLocaleDateString("en-IN")}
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
      <AddLocationDialog open={addOpen && canCreate} onOpenChange={setAddOpen} />

      {/* Update */}
      <AddLocationDialog
        open={!!locationToEdit && canUpdate}
        onOpenChange={(open) => !open && setLocationToEdit(null)}
        isEdit
        locationId={locationToEdit?._id}
        location={locationToEdit}
      />

      {/* Delete */}
      <ConfirmationDialog
        open={!!locationToDelete && canDelete}
        onOpenChange={handleConfirmDialogClose}
        onConfirm={handleConfirmDelete}
        message={`Are you sure you want to delete location "${locationToDelete?.name}"?`}
        isPending={isPending}
      />
    </div>
  );
}

export default ListLocations;