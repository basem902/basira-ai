export const dynamic = "force-dynamic";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Building2, TrendingUp, AlertTriangle, Download, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrendChart } from "@/components/charts/trend-chart";
import { ScoreRadar } from "@/components/charts/score-radar";
import { TopNeighborhoods } from "@/components/dashboard/top-neighborhoods";
import { WatchtowerPreview } from "@/components/dashboard/watchtower-preview";
import { WatchlistSnapshot } from "@/components/dashboard/watchlist-snapshot";
import { ExecutiveSummary } from "@/components/dashboard/executive-summary";
import { DashboardEmptyStateCta } from "@/components/dashboard/empty-state-cta";

import { AnimatedContainer, AnimatedItem } from "@/components/shared/animated-container";

import { getUser, getOrgContext, getProfile } from "@/services/auth.service";
import { getNeighborhoods } from "@/services/neighborhoods.service";
import { getWatchtowerSummary } from "@/services/watchtower.service";
import { getWatchlists, getWatchlistById } from "@/services/watchlists.service";
import { getInsights } from "@/services/insights.service";
import { getDashboardKPIs, type DashboardKPIs } from "@/services/dashboard.service";

import type {
  NeighborhoodWithScores,
  WatchlistWithItems,
  GeneratedInsight,
  Alert,
  AlertEvent,
} from "@/types/database";

type RecentEvent = AlertEvent & { alert: Pick<Alert, "name" | "type"> };

export default async function DashboardPage() {
  let neighborhoods: NeighborhoodWithScores[] = [];
  let recentEvents: RecentEvent[] = [];
  let firstWatchlist: WatchlistWithItems | null = null;
  let executiveInsight: GeneratedInsight | null = null;
  let kpis: DashboardKPIs | null = null;
  let canImport = false;

  let fatalError = false;

  try {
    const user = await getUser();
    if (!user) throw new Error("Unauthenticated");
    const orgContext = await getOrgContext(user.id);
    if (!orgContext) throw new Error("No organization context");

    const organizationId = orgContext.organization_id;

    // Determine if the current user can reach /admin/imports
    // (gated by proxy.ts to admin/analyst roles).
    try {
      const profile = await getProfile(user.id);
      canImport = profile.role === "admin" || profile.role === "analyst";
    } catch {
      canImport = false;
    }

    // جلب البيانات بالتوازي مع معالجة فشل كل طلب على حدة
    const [
      neighborhoodsResult,
      watchtowerResult,
      watchlistsResult,
      insightsResult,
      kpisResult,
    ] = await Promise.allSettled([
      getNeighborhoods(
        organizationId,
        undefined,
        { page: 1, per_page: 5 },
        { field: "name_ar", direction: "asc" }
      ),
      getWatchtowerSummary(organizationId),
      getWatchlists(organizationId),
      getInsights(
        organizationId,
        { type: "executive_summary", status: "published" },
        { page: 1, per_page: 1 }
      ),
      getDashboardKPIs(organizationId),
    ]);

    // إذا فشلت كل الطلبات الحرجة نعرض شريط الخطأ
    const allFailed =
      neighborhoodsResult.status === "rejected" &&
      watchtowerResult.status === "rejected" &&
      watchlistsResult.status === "rejected" &&
      insightsResult.status === "rejected" &&
      kpisResult.status === "rejected";

    if (allFailed) {
      fatalError = true;
    }

    if (neighborhoodsResult.status === "fulfilled") {
      neighborhoods = neighborhoodsResult.value.data;
    } else {
      console.error(
        "[dashboard/page] getNeighborhoods failed:",
        neighborhoodsResult.reason
      );
    }

    if (watchtowerResult.status === "fulfilled") {
      recentEvents = watchtowerResult.value.recent_events.slice(0, 3);
    } else {
      console.error(
        "[dashboard/page] getWatchtowerSummary failed:",
        watchtowerResult.reason
      );
    }

    if (watchlistsResult.status === "fulfilled") {
      const lists = watchlistsResult.value;
      if (lists.length > 0) {
        try {
          firstWatchlist = await getWatchlistById(lists[0].id, organizationId);
        } catch (err) {
          console.error(
            "[dashboard/page] getWatchlistById failed:",
            err
          );
        }
      }
    } else {
      console.error(
        "[dashboard/page] getWatchlists failed:",
        watchlistsResult.reason
      );
    }

    if (insightsResult.status === "fulfilled") {
      executiveInsight = insightsResult.value.data[0] ?? null;
    } else {
      console.error(
        "[dashboard/page] getInsights failed:",
        insightsResult.reason
      );
    }

    if (kpisResult.status === "fulfilled") {
      kpis = kpisResult.value;
    } else {
      console.error(
        "[dashboard/page] getDashboardKPIs failed:",
        kpisResult.reason
      );
    }
  } catch (err) {
    console.error("[dashboard/page] failed to load dashboard:", err);
    fatalError = true;
  }

  // قيم KPI الرئيسية — ماخوذة من دالة get_dashboard_kpis في قاعدة البيانات
  const totalNeighborhoodsValue = kpis ? String(kpis.total_neighborhoods) : "—";
  const avgScoreValue =
    kpis && kpis.avg_score !== null
      ? `${Math.round(kpis.avg_score)}/100`
      : "—";
  const opportunitiesValue = kpis ? String(kpis.opportunities_count) : "—";
  const activeAlertsValue = kpis ? String(kpis.active_alerts) : "—";

  // حالة فارغة: لا توجد بيانات لوحة قيادة بعد
  const isDashboardEmpty =
    !fatalError &&
    !!kpis &&
    kpis.total_neighborhoods === 0 &&
    kpis.opportunities_count === 0 &&
    kpis.active_alerts === 0 &&
    kpis.total_transactions === 0;

  return (
    <AnimatedContainer stagger className="flex flex-col gap-6 pb-10">
      <PageHeader
        title="اللوحة التنفيذية"
        description="ملخص أداء السوق العقاري لمدينة جدة والمؤشرات الحيوية"
      >
        <Button className="gap-2">
          <Download className="h-4 w-4" />
          تصدير التقرير
        </Button>
      </PageHeader>

      {fatalError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          حدث خطأ أثناء تحميل لوحة القيادة
        </div>
      )}

      {isDashboardEmpty && (
        <AnimatedItem>
          <DashboardEmptyStateCta canImport={canImport} />
        </AnimatedItem>
      )}

      <AnimatedItem className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          title="عدد الأحياء المُقيَّمة"
          value={totalNeighborhoodsValue}
          icon={Building2}
        />
        <StatCard
          title="متوسط درجة السوق"
          value={avgScoreValue}
          icon={TrendingUp}
        />
        <StatCard
          title="الفرص المتاحة"
          value={opportunitiesValue}
          description="الأحياء بدرجة فرصة ≥ ٧٠"
          icon={Target}
        />
        <StatCard
          title="التنبيهات النشطة"
          value={activeAlertsValue}
          description="قواعد التنبيه المُفعَّلة"
          icon={AlertTriangle}
        />
      </AnimatedItem>

      <AnimatedItem>
        <ExecutiveSummary insight={executiveInsight} neighborhoods={neighborhoods} />
      </AnimatedItem>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-7">
        <AnimatedItem className="md:col-span-2 xl:col-span-5 rounded-xl border bg-card text-card-foreground shadow-sm flex flex-col">
          <div className="p-4 sm:p-6 pb-2 border-b">
            <h3 className="font-semibold text-base sm:text-lg">مخطط اتجاهات أسعار المتر المتوقعة (جدة)</h3>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">توقعات النماذج الذكية للأشهر القادمة بناءً على البيانات التاريخية</p>
          </div>
          <div className="p-4 sm:p-6 pt-4 sm:pt-6 h-64 sm:h-80 md:h-[380px] w-full min-h-[200px] mt-auto">
            <TrendChart />
          </div>
        </AnimatedItem>

        <AnimatedItem className="md:col-span-2 xl:col-span-2 rounded-xl border bg-card text-card-foreground shadow-sm flex flex-col p-6">
          <h3 className="font-semibold flex items-center gap-2 mb-6">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            برج المراقبة (مباشر)
          </h3>
          <WatchtowerPreview events={recentEvents} />
        </AnimatedItem>
      </div>

      <AnimatedItem className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border bg-card shadow-sm p-6 flex flex-col h-64 sm:h-80 md:h-[400px]">
          <h3 className="font-semibold mb-6">أفضل الأحياء أداءً (جدة)</h3>
          <div className="flex-1 overflow-auto pr-1">
            <TopNeighborhoods neighborhoods={neighborhoods} />
          </div>
        </div>
        <div className="rounded-xl border bg-card shadow-sm p-6 lg:col-span-2 flex flex-col h-64 sm:h-80 md:h-[400px]">
          <h3 className="font-semibold mb-2">رادار الفرص (خريطة المزايا)</h3>
          <p className="text-sm text-muted-foreground mb-6">مقارنة المؤشرات الأساسية لأفضل 3 أحياء حسب التقييم</p>
          <div className="flex-1 w-full min-h-[200px] relative">
             <ScoreRadar />
          </div>
        </div>
      </AnimatedItem>

      <AnimatedItem className="rounded-xl border bg-card shadow-sm p-6">
        <h3 className="font-semibold mb-6">لمحة قائمة المتابعة</h3>
        <WatchlistSnapshot watchlist={firstWatchlist} />
      </AnimatedItem>
    </AnimatedContainer>
  );
}
