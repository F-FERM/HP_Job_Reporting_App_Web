import { Skeleton } from "@/src/components/ui/skeleton";

const JobFormCardSkeleton = () =>
  Array.from({ length: 6 }).map((_, i) => (
    <div
      key={i}
      className="flex min-h-[220px] flex-col gap-3 rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF] p-[14px]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex gap-2">
            <Skeleton className="h-[13px] w-[80px] rounded-full" />
            <Skeleton className="h-[13px] w-[70px] rounded-full" />
          </div>
          <Skeleton className="h-4 w-[170px] max-w-full" />
        </div>
        <div className="flex shrink-0 gap-1">
          <Skeleton className="size-8 rounded" />
          <Skeleton className="size-8 rounded" />
        </div>
      </div>

      <div className="flex gap-2">
        <Skeleton className="h-5 w-[70px] rounded-full" />
        <Skeleton className="h-5 w-[90px] rounded-full" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>

      <Skeleton className="mt-auto h-4 w-full" />
    </div>
  ));

export default JobFormCardSkeleton;