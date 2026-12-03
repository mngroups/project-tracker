import { Skeleton } from "@mono/ui";

export function HomeSkeleton() {
  return (
    <div data-testid="home-skeleton" className="space-y-6 md:space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-5 w-48 max-w-full" />
      </div>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_20rem] md:gap-8">
        <div className="space-y-6">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-2xl max-md:hidden" />
      </div>
    </div>
  );
}
