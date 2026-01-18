import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-slate-200",
        className
      )}
    />
  );
}

export function SkeletonCard({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-slate-200 bg-white p-6 space-y-4",
        className
      )}
    >
      <Skeleton className="h-6 w-1/3" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

export function SkeletonText({ lines = 3, className }: SkeletonProps & { lines?: number }) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn(
            "h-4",
            i === lines - 1 ? "w-2/3" : "w-full"
          )}
        />
      ))}
    </div>
  );
}

export function SkeletonAvatar({ className }: SkeletonProps) {
  return (
    <Skeleton
      className={cn("h-10 w-10 rounded-full", className)}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in-0 duration-300">
      {/* Hero Skeleton */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-10 w-48" />
            <div className="flex gap-4">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
          <div className="flex flex-col items-end gap-3">
            <Skeleton className="h-4 w-32" />
            <div className="flex gap-1">
              <Skeleton className="w-8 h-3 rounded-full" />
              <Skeleton className="w-8 h-3 rounded-full" />
              <Skeleton className="w-8 h-3 rounded-full" />
            </div>
          </div>
        </div>
        <div className="mt-6 pt-6 border-t border-slate-100">
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>

      {/* Captaincy Skeleton */}
      <SkeletonCard />

      {/* Transfer Hub Skeleton */}
      <SkeletonCard className="min-h-[300px]" />

      {/* Risk & Strategy Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>

      {/* TL;DR Skeleton */}
      <SkeletonCard />
    </div>
  );
}
