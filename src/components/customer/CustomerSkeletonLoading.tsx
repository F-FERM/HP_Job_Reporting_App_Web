import { Skeleton } from "@/src/components/ui/skeleton";

const CustomerCardSkeleton = () =>
  Array.from({ length: 6 }).map((_, i) => (
    <div
      key={i}
      className="flex min-h-[150px] flex-col gap-3 rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF] p-[14px]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-[13px] w-[60px] rounded-full" />
          <Skeleton className="h-4 w-[150px]" />
        </div>
        <div className="flex gap-1">
          <Skeleton className="size-8 rounded" />
          <Skeleton className="size-8 rounded" />
        </div>
      </div>
      <Skeleton className="h-3 w-[120px]" />
      <Skeleton className="h-3 w-[180px]" />
      <Skeleton className="mt-auto h-3 w-full" />
    </div>
  ));

export default CustomerCardSkeleton;