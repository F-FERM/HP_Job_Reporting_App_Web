"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import UserGroupTable from "./UserGroupTable";
import { ListPrivilegeApi } from "@/src/api/privilege/api/getAll";


const ListUserGroups = () => {
  
  const router = useRouter();
  const pathname = usePathname();
  const breadcrumb = pathname.split("/").filter(Boolean).slice(1).join(" / ");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Debounce search so the API isn't hit on every keystroke
  useEffect(() => {
    const t = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading, isPlaceholderData } = useQuery({
    queryKey: ["privilegeList", currentPage, itemsPerPage, searchQuery],
    queryFn: () =>
      ListPrivilegeApi({
        search: searchQuery || undefined,
        page: currentPage,
        limit: itemsPerPage,
      }),
    placeholderData: keepPreviousData,
  });

  const userGroups = Array.isArray(data?.data) ? data.data : [];
  const totalItems = data?.pagination?.totalCount || 0;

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

  return (
    <div className="min-h-screen p-1">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-6 sm:mb-8">
        <div className="min-w-0">
          <h1 className="text-[20px] sm:text-[22px] font-medium text-[#000000]">
            User Groups
          </h1>
          {breadcrumb && (
            <p className="text-[14px] sm:text-[16px] font-normal mt-0.5 text-[#000000] truncate">
              {breadcrumb}
            </p>
          )}
        </div>

       
          <Link
            href="/job-reporting/settings/user-group/add"
            aria-label="Add User Group"
            className="shrink-0 h-11 w-11 sm:h-12 sm:w-12 flex items-center justify-center bg-primary hover:bg-primary/90 text-white rounded-md shadow transition-colors"
          >
            <Plus size={20} />
          </Link>
        
      </div>

      {/* Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden py-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 sm:px-6 mb-2">
          <h2 className="text-[18px] sm:text-[22px] font-medium text-[#000000] shrink-0">
            User Groups
          </h2>

          <div className="relative w-full sm:max-w-[362px]">
            <Search
              size={20}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-black"
            />
            <input
              type="text"
              placeholder="Search..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full h-[46px] sm:h-[50px] pl-10 pr-5 text-sm border placeholder:text-[#4D4D4D] placeholder:text-[16px] shadow-sm placeholder:font-normal border-gray-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#4B1D6E]/20"
            />
          </div>
        </div>

        <div className={isPlaceholderData ? "opacity-60 transition-opacity" : ""}>
          <UserGroupTable
            data={userGroups}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            itemsPerPage={itemsPerPage}
            setItemsPerPage={setItemsPerPage}
            totalItems={totalItems}
            isLoading={isLoading}
            onRowClick={(group) =>
              router.push(`/job-reporting/settings/user-group/${group._id}`)
            }
          />
        </div>
      </div>
    </div>
  );
};

export default ListUserGroups;