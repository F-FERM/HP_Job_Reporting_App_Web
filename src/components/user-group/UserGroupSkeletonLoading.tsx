"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";

const bar = "bg-gray-200 rounded animate-pulse";

const UserGroupTableSkeleton = () => (
  <>
    {/* Table (md and above) */}
    <div className="hidden md:block w-full overflow-x-auto">
      <Table style={{ minWidth: "720px" }} className="w-full">
        <TableHeader>
          <TableRow>
            {["NO.", "NAME", "ROLES", "CREATED AT", "UPDATED AT", ""].map(
              (h, i) => (
                <TableHead
                  key={i}
                  className="py-2 px-3 text-[13px] lg:text-[14px] font-medium text-[#8E8E8E] uppercase tracking-wider whitespace-nowrap"
                >
                  {h}
                </TableHead>
              ),
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 6 }).map((_, i) => (
            <TableRow key={i} className="border-b border-gray-100">
              <TableCell className="py-3 px-3">
                <div className={`h-4 w-6 ${bar}`} />
              </TableCell>
              <TableCell className="py-3 px-3">
                <div className={`h-4 w-32 ${bar}`} />
              </TableCell>
              <TableCell className="py-3 px-3">
                <div className="flex gap-1">
                  <div className={`h-5 w-16 rounded-full ${bar}`} />
                  <div className={`h-5 w-16 rounded-full ${bar}`} />
                </div>
              </TableCell>
              <TableCell className="py-3 px-3">
                <div className={`h-4 w-24 ${bar}`} />
              </TableCell>
              <TableCell className="py-3 px-3">
                <div className={`h-4 w-24 ${bar}`} />
              </TableCell>
              <TableCell className="py-3 px-3">
                <div className="flex gap-2">
                  <div className={`h-8 w-8 ${bar}`} />
                  <div className={`h-8 w-8 ${bar}`} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>

    {/* Cards (below md) */}
    <div className="md:hidden divide-y divide-gray-100">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-2">
              <div className={`h-3 w-6 ${bar}`} />
              <div className={`h-5 w-36 ${bar}`} />
            </div>
            <div className="flex gap-2">
              <div className={`h-8 w-8 ${bar}`} />
              <div className={`h-8 w-8 ${bar}`} />
            </div>
          </div>
          <div className="mt-3 flex gap-1">
            <div className={`h-5 w-16 rounded-full ${bar}`} />
            <div className={`h-5 w-16 rounded-full ${bar}`} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className={`h-8 w-full ${bar}`} />
            <div className={`h-8 w-full ${bar}`} />
          </div>
        </div>
      ))}
    </div>
  </>
);

export default UserGroupTableSkeleton;