import { Skeleton } from "@/src/components/ui/skeleton";

const UserCardSkeleton = () =>
  Array.from({ length: 6 }).map((_, i) => (
    <div
      key={i}
      className="flex min-h-[170px] flex-col gap-3 rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF] p-[14px]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-2">
          <Skeleton className="h-[13px] w-[60px] rounded-full" />
          <Skeleton className="h-4 w-[150px] max-w-full" />
        </div>
        <div className="flex gap-1">
          <Skeleton className="size-8 rounded" />
          <Skeleton className="size-8 rounded" />
        </div>
      </div>
      <Skeleton className="h-3 w-[140px] max-w-full" />
      <Skeleton className="h-3 w-[200px] max-w-full" />
      <Skeleton className="h-3 w-[100px] max-w-full" />
      <Skeleton className="mt-auto h-3 w-full" />
    </div>
  ));

export default UserCardSkeleton;