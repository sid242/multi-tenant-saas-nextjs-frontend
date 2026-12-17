import { Skeleton } from "@/components/ui/skeleton";

/** Route-level loading fallback for direct navigation to Email Templates. */
export default function Loading() {
  return (
    <div className="space-y-4" aria-busy="true">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-10 w-80" />
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}
