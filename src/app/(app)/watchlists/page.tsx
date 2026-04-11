export const dynamic = "force-dynamic";

import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Star, Eye, MoreHorizontal, Clock, FolderSearch } from "lucide-react";
import { getWatchlists } from "@/services/watchlists.service";
import { getUser, getOrgContext } from "@/services/auth.service";
import { CreateWatchlistDialog } from "@/components/watchlists/create-watchlist-dialog";

export default async function WatchlistsPage() {
  let watchlists: Awaited<ReturnType<typeof getWatchlists>> = [];
  let loadError = false;

  try {
    const user = await getUser();
    if (!user) {
      throw new Error("Unauthenticated");
    }
    const orgContext = await getOrgContext(user.id);
    if (!orgContext) {
      throw new Error("No organization context");
    }
    watchlists = await getWatchlists(orgContext.organization_id);
  } catch (err) {
    console.error("[watchlists/page] failed to load watchlists:", err);
    loadError = true;
  }

  const formatUpdatedAt = (value: string | null | undefined) => {
    if (!value) return "";
    try {
      return new Date(value).toLocaleDateString("ar-SA");
    } catch {
      return "";
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <PageHeader
        title="قوائم المتابعة"
        description="تتبع الأحياء والمناطق والعقارات المفضلة للرجوع إليها سريعاً، مع تلقي تنبيهات من المحرك عند حدوث تغيرات مفصلية."
      >
        <CreateWatchlistDialog />
      </PageHeader>

      {loadError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          حدث خطأ أثناء تحميل قوائم المتابعة
        </div>
      )}

      {!loadError && watchlists.length === 0 ? (
        <EmptyState
          icon={FolderSearch}
          title="لا توجد قوائم متابعة بعد"
          description="ابدأ بإنشاء قائمة متابعة لتتبع الأحياء والمناطق العقارية المهمة وتلقي تنبيهات فورية عند حدوث تغيرات."
          actionLabel="إنشاء قائمة جديدة"
        />
      ) : (
        !loadError && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {watchlists.map((list) => (
              <div
                key={list.id}
                className="rounded-xl border bg-card p-6 shadow-sm hover:shadow-lg transition-all duration-200 group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-muted-foreground" />
                    <h3 className="font-semibold group-hover:text-primary transition-colors">
                      {list.name}
                    </h3>
                  </div>
                  <button className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-muted transition-colors">
                    <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                  </button>
                </div>

                {list.description && (
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                    {list.description}
                  </p>
                )}

                <div className="flex items-center justify-between text-xs text-muted-foreground border-t pt-3">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3 w-3" /> {list.item_count} عناصر
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {formatUpdatedAt(list.updated_at)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
