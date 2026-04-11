import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { FileDown, ArrowRight, TrendingUp, AlertTriangle, Activity } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ScoreBadge } from "@/components/shared/score-badge";
import { NeighborhoodDNA } from "@/components/neighborhoods/neighborhood-dna";
import { Badge } from "@/components/ui/badge";
import { TrendChart } from "@/components/charts/trend-chart";
import { getUser, getOrgContext } from "@/services/auth.service";
import {
  getNeighborhoodById,
  getComparableNeighborhoods,
} from "@/services/neighborhoods.service";
import type { MarketPhase } from "@/types/database";

export const dynamic = "force-dynamic";

interface NeighborhoodDetailsPageProps {
  params: Promise<{ id: string }>;
}

const PHASE_LABELS: Record<MarketPhase, string> = {
  rising: "نمو متسارع",
  stable: "مستقر",
  overheated: "تشبع",
  weak: "تصحيح",
  early_opportunity: "فرصة مقبلة",
};

function formatScore(score: number | null | undefined): number {
  if (score == null) return 0;
  return Math.round((score / 10) * 10) / 10;
}

function getPhaseLabel(phase: MarketPhase | null | undefined): string {
  if (!phase) return "غير محدد";
  return PHASE_LABELS[phase] ?? "غير محدد";
}

function getRatingLabel(overall: number | null | undefined): string {
  if (overall == null) return "غير مُقيم";
  if (overall >= 85) return "ممتاز";
  if (overall >= 70) return "جيد جداً";
  if (overall >= 55) return "جيد";
  if (overall >= 40) return "متوسط";
  return "ضعيف";
}

export default async function NeighborhoodDetailsPage({
  params,
}: NeighborhoodDetailsPageProps) {
  const { id } = await params;

  const user = await getUser();
  if (!user) notFound();
  const orgContext = await getOrgContext(user.id);
  if (!orgContext) notFound();

  const organizationId = orgContext.organization_id;

  let neighborhood: Awaited<ReturnType<typeof getNeighborhoodById>> | null = null;
  let comparables: Awaited<ReturnType<typeof getComparableNeighborhoods>> = [];

  try {
    const [nbResult, compResult] = await Promise.allSettled([
      getNeighborhoodById(id, organizationId),
      getComparableNeighborhoods(id, organizationId),
    ]);

    if (nbResult.status === "fulfilled") {
      neighborhood = nbResult.value;
    } else {
      console.error("[neighborhoods/detail] failed:", nbResult.reason);
    }

    if (compResult.status === "fulfilled") {
      comparables = compResult.value;
    } else {
      console.error("[neighborhoods/detail] comparables failed:", compResult.reason);
    }
  } catch (err) {
    console.error("[neighborhoods/detail] unexpected error:", err);
  }

  if (!neighborhood || !neighborhood.id) {
    notFound();
  }

  const name = neighborhood.name_ar || neighborhood.name;
  const cityName = neighborhood.city?.name_ar || neighborhood.city?.name || "";
  const overall = neighborhood.area_score?.overall_score ?? null;
  const score = formatScore(overall);
  const phase = getPhaseLabel(neighborhood.market_phase?.phase);
  const ratingLabel = getRatingLabel(overall);
  const opportunity = Math.round(neighborhood.area_score?.opportunity_score ?? 0);
  const dnaSummary = neighborhood.dna_profile?.summary ?? null;
  const riskFactors = neighborhood.dna_profile?.risk_factors ?? null;

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <Link
          href="/intelligence/neighborhoods"
          className="hover:text-primary transition-colors flex items-center gap-1"
        >
          <ArrowRight className="h-4 w-4" /> العودة للقائمة
        </Link>
        <span>/</span>
        <span>{cityName}</span>
        <span>/</span>
        <span className="text-foreground font-medium">{name}</span>
      </div>

      <PageHeader
        title={name}
        description="تحليل تفصيلي شامل مدعوم بالذكاء الاصطناعي بناءً على بيانات المنظمة."
      >
        <Button variant="outline" className="gap-2">
          <FileDown className="h-4 w-4" />
          تحميل المذكرة الاستثمارية
        </Button>
      </PageHeader>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border bg-card p-5 shadow-sm flex flex-col gap-2">
              <span className="text-sm font-medium text-muted-foreground">
                التقييم الشامل الذكي
              </span>
              <div className="flex items-end gap-3 mt-1">
                <ScoreBadge score={score} max={10} className="text-lg px-3 py-1" />
                <Badge
                  variant="outline"
                  className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800 mb-1"
                >
                  {ratingLabel}
                </Badge>
              </div>
            </div>

            <div className="rounded-xl border bg-card p-5 shadow-sm flex flex-col gap-2">
              <span className="text-sm font-medium text-muted-foreground">مرحلة السوق</span>
              <div className="flex items-center gap-2 mt-2">
                <TrendingUp className="h-5 w-5 text-emerald-500" />
                <span className="text-lg font-bold">{phase}</span>
              </div>
            </div>

            <div className="rounded-xl border bg-card p-5 shadow-sm flex flex-col gap-2">
              <span className="text-sm font-medium text-muted-foreground">درجة الفرصة</span>
              <div className="flex items-center gap-2 mt-2">
                <Activity className="h-5 w-5 text-indigo-500" />
                <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
                  {opportunity} / 100
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card shadow-sm flex flex-col">
            <div className="p-6 pb-0 border-b pb-4 mb-4">
              <h3 className="font-semibold text-lg">تحليل اتجاهات الأسعار (تاريخي ومستقبلي)</h3>
            </div>
            <div className="h-[300px] w-full px-6 pb-6 mt-2">
              <TrendChart />
            </div>
          </div>

          {riskFactors && riskFactors.length > 0 && (
            <div className="rounded-xl border bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900 shadow-sm p-6 flex gap-4">
              <AlertTriangle className="h-6 w-6 text-rose-500 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-rose-900 dark:text-rose-400 text-lg mb-2">
                  تنبيه المخاطر
                </h3>
                <ul className="text-rose-700 dark:text-rose-300/80 leading-relaxed text-sm list-disc pe-5 space-y-1">
                  {riskFactors.map((rf, idx) => (
                    <li key={idx}>{rf}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {comparables.length > 0 && (
            <div className="rounded-xl border bg-card shadow-sm p-6">
              <h3 className="font-semibold text-lg mb-4">أحياء مشابهة</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {comparables.map((c) => (
                  <Link
                    key={c.id}
                    href={`/intelligence/neighborhoods/${c.id}`}
                    className="flex items-center justify-between rounded-lg border bg-background p-3 hover:border-primary/60 transition-colors"
                  >
                    <div>
                      <div className="font-medium">{c.name_ar || c.name}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {c.city?.name_ar || c.city?.name || ""}
                      </div>
                    </div>
                    <ScoreBadge score={formatScore(c.area_score?.overall_score)} max={10} />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border bg-card shadow-sm p-6 flex flex-col items-center">
            <h3 className="font-semibold mb-4 w-full text-right">بصمة الـ DNA للحي</h3>
            <NeighborhoodDNA />
          </div>

          <div className="rounded-xl border bg-card shadow-sm p-6">
            <h3 className="font-semibold mb-4">ملخص الذكاء الاصطناعي</h3>
            <p className="text-sm text-muted-foreground leading-loose">
              {dnaSummary ||
                `يعتبر ${name} من الأحياء التي تتم متابعتها ضمن منظمتك. لم يتم توليد ملخص ذكي بعد — قم بتشغيل محرك التحليل لإنشاء ملخص تفصيلي مبني على البيانات الحالية.`}
            </p>
            <Button className="w-full mt-6" variant="outline">
              توليد تقرير مفصل (AI)
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
