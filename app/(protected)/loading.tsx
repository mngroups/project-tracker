import { Skeleton } from "@mono/ui";

export default function ProtectedLoading() {
  return (
    <div data-testid="route-loading" className="min-w-0 space-y-6 md:space-y-8">
      <Skeleton className="h-9 w-1/3" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}
