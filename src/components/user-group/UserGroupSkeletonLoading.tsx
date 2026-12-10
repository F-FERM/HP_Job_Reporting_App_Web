"use client";

const bar = "animate-pulse rounded bg-[#D9D9D9]";

const UserGroupTableSkeleton = ({ count = 6 }: { count?: number }) => (
  <section
    aria-busy="true"
    aria-label="Loading user groups"
    className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
  >
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="flex min-h-[150px] min-w-0 flex-col gap-[6px] rounded-[10px] border border-[#A8A8A8] bg-[#EFEFEF] pb-[13px] pl-[15px] pr-[14px] pt-[14px]"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-[6px]">
            <div className="flex gap-[6px]">
              <div className={`h-[13px] w-10 rounded-full ${bar}`} />
              <div className={`h-[13px] w-12 rounded-full ${bar}`} />
            </div>
            <div className={`h-4 w-36 max-w-full ${bar}`} />
          </div>
          <div className="flex shrink-0 gap-1">
            <div className={`size-8 ${bar}`} />
            <div className={`size-8 ${bar}`} />
          </div>
        </div>

        <div className="flex flex-col gap-[8px] border-t border-[#BDBDBD] pt-[8px]">
          <div className={`h-3 w-4/5 ${bar}`} />
          <div className="flex gap-1">
            <div className={`h-4 w-16 rounded-full ${bar}`} />
            <div className={`h-4 w-14 rounded-full ${bar}`} />
            <div className={`h-4 w-10 rounded-full ${bar}`} />
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[#BDBDBD] pt-[8px]">
          <div className={`h-3 w-16 ${bar}`} />
          <div className={`h-3 w-20 ${bar}`} />
        </div>
      </div>
    ))}
  </section>
);

export default UserGroupTableSkeleton;