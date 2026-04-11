import { Eye, Star } from "lucide-react";
import Link from "next/link";
import type { WatchlistWithItems } from "@/types/database";

interface WatchlistSnapshotProps {
  watchlist: WatchlistWithItems | null;
}

function formatUpdated(value: string | null | undefined): string {
  if (!value) return "";
  try {
    const date = new Date(value);
    const diffMs = Date.now() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return "اليوم";
    if (diffDays === 1) return "أمس";
    return `منذ ${diffDays} أيام`;
  } catch {
    return "";
  }
}

export function WatchlistSnapshot({ watchlist }: WatchlistSnapshotProps) {
  if (!watchlist || !watchlist.items || watchlist.items.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
        لا توجد عناصر في قائمة المتابعة
      </div>
    );
  }

  const lastUpdate = formatUpdated(watchlist.updated_at);

  return (
    <div className="space-y-3">
      {watchlist.items.slice(0, 5).map((item, idx) => (
        <Link key={item.id} href="/watchlists" className="block">
          <div className="flex items-center justify-between p-3 rounded-lg border bg-background hover:bg-muted/50 transition-colors group">
            <div className="flex items-center gap-3">
              {idx === 0 ? (
                <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
              ) : (
                <Star className="h-4 w-4 text-muted-foreground" />
              )}
              <div>
                <span className="text-sm font-medium group-hover:text-primary transition-colors">
                  {item.neighborhood?.name_ar || item.neighborhood?.name || watchlist.name}
                </span>
                <p className="text-xs text-muted-foreground">
                  {watchlist.name}
                  {lastUpdate ? ` · ${lastUpdate}` : ""}
                </p>
              </div>
            </div>
            <Eye className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </Link>
      ))}
    </div>
  );
}
