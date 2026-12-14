"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ListPrivilegeApi } from "@/src/api/privilege/api/getAll";
import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import NoPermission from "../common/NoPermission";
import PageHeader from "../common/PageHeader";
import { PaginationComponent } from "../common/PaginationComponent";
import SearchBar from "../common/Searchbar";
import ErrorHandling from "../Error/ErrorHandling";
import UserGroupTable, { USER_GROUP_ROUTE } from "./UserGroupTable";
import UserGroupTableSkeleton from "./UserGroupSkeletonLoading";
import customerIcon from "../../../public/icons/user group.png"

const ListUserGroups = () => {
  const router = useRouter();
  const { canCreate, canRead, isLoaded, hasAccess } =
    usePermissions(MODULES.PRIVILEGE);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [query, setQuery] = useState("");

  const { data, isLoading, isPlaceholderData, isError, error } = useQuery({
    queryKey: ["privilegeList", currentPage, pageSize, query],
    queryFn: () =>
      ListPrivilegeApi({
        search: query || undefined,
        page: currentPage,
        limit: pageSize,
      }),
    placeholderData: keepPreviousData,
    enabled: isLoaded && canRead,
  });

  const userGroups = Array.isArray(data?.data) ? data.data : [];
  const totalCount = data?.pagination?.totalCount ?? 0;

  // Go back a page when the current one becomes empty (e.g. after delete)
  useEffect(() => {
    if (
      !isLoading &&
      !isPlaceholderData &&
      userGroups.length === 0 &&
      currentPage > 1
    ) {
      setCurrentPage((prev) => prev - 1);
    }
  }, [userGroups.length, isLoading, isPlaceholderData, currentPage]);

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
        title="User Groups"
        subtitle="Manage user groups and what each group can access."
        icon={customerIcon}
        actions={
          canCreate
            ? [
                {
                  label: "Add User Group",
                  icon: <Plus />,
                  onClick: () => router.push(`${USER_GROUP_ROUTE}/add`),
                },
              ]
            : []
        }
      />

      {!isLoaded ? (
        <UserGroupTableSkeleton />
      ) : !canRead ? (
        <div className="rounded-[10px] bg-[#EFEFEF] px-4 py-12 text-center font-poppins text-[13px] text-[#848484]">
          You do not have permission to view user groups.
        </div>
      ) : (
        <>
          {/* Search */}
          <section className="rounded-[10px] bg-[#EFEFEF] px-4 py-3 sm:px-5">
            <SearchBar
              icon={Search}
              placeholder="Search by group name..."
              value={query}
              onSearch={(v) => {
                setQuery(v.trim());
                setCurrentPage(1);
              }}
              className="w-full max-w-none sm:w-[321px]"
            />
          </section>

          {/* Cards */}
          <div
            className={isPlaceholderData ? "opacity-60 transition-opacity" : ""}
          >
            <UserGroupTable
              data={userGroups}
              currentPage={currentPage}
              itemsPerPage={pageSize}
              isLoading={isLoading}
              // onRowClick={(group) =>
              //   router.push(`${USER_GROUP_ROUTE}/${group._id}`)
              // }
            />
          </div>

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
    </div>
  );
};

export default ListUserGroups;