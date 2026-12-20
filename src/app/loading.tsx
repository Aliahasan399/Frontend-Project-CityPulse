import { Skeleton } from "@/components/ui/states";

export default function Loading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading page">
      <div className="space-y-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-11 w-2/3 max-w-md" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <Skeleton className="h-[380px] rounded-[22px] lg:col-span-8" />
        <Skeleton className="h-[380px] rounded-[22px] lg:col-span-4" />
        <Skeleton className="h-48 rounded-[22px] lg:col-span-4" />
        <Skeleton className="h-48 rounded-[22px] lg:col-span-4" />
        <Skeleton className="h-48 rounded-[22px] lg:col-span-4" />
      </div>
    </div>
  );
}
