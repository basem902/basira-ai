/**
 * Basira AI - (app) Loading Skeleton
 * حالة تحميل عامة لمجموعة (app)
 */

export default function AppLoading() {
  return (
    <div className="flex min-h-[60vh] w-full flex-col gap-6 p-4 sm:p-6">
      {/* Header skeleton */}
      <div className="flex flex-col gap-3">
        <div className="h-7 w-3/5 max-w-48 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-4/5 max-w-72 animate-pulse rounded-md bg-muted/70" />
      </div>

      {/* KPI skeleton row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={`kpi-${i}`}
            className="flex flex-col gap-2 rounded-xl bg-card p-3 sm:p-4 ring-1 ring-foreground/10"
          >
            <div className="h-4 w-3/4 animate-pulse rounded-md bg-muted" />
            <div className="h-7 w-1/2 animate-pulse rounded-md bg-muted/60" />
          </div>
        ))}
      </div>

      {/* Cards grid skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={`card-${i}`}
            className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
          >
            <div className="h-5 w-3/4 max-w-32 animate-pulse rounded-md bg-muted" />
            <div className="h-24 w-full animate-pulse rounded-md bg-muted/60" />
            <div className="h-4 w-1/2 max-w-24 animate-pulse rounded-md bg-muted/70" />
          </div>
        ))}
      </div>
    </div>
  )
}
