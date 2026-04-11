"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/services/auth.service";
import { getNeighborhoods } from "@/services/neighborhoods.service";
import {
  generateExecutiveSummaryInsight,
  type NeighborhoodMarketData,
  type SummaryGeneratorInput,
} from "@/services/ai/generators/summary.generator";
import { toJsonb } from "@/types/database";
import type { InsightStatus, MarketPhase } from "@/types/database";
import type { NeighborhoodWithScores } from "@/types/database";

// ============================================================================
// Helpers
// ============================================================================

/** Map NeighborhoodWithScores to the shape expected by the summary generator. */
function toNeighborhoodMarketData(
  row: NeighborhoodWithScores,
): NeighborhoodMarketData {
  const scores = row.area_score;
  const phase: MarketPhase = row.market_phase?.phase ?? "stable";
  return {
    neighborhood_id: row.id,
    name_ar: row.name_ar,
    overall_score: scores?.overall_score ?? 0,
    opportunity_score: scores?.opportunity_score ?? 0,
    risk_score: scores?.risk_score ?? 0,
    liquidity_score: scores?.liquidity_score ?? 0,
    momentum_score: scores?.momentum_score ?? 0,
    pricing_confidence: scores?.pricing_confidence ?? 0,
    market_phase: phase,
    avg_price: 0,
    median_price: 0,
    transaction_count: 0,
    price_change_pct: 0,
    volume_change_pct: 0,
  };
}

// ============================================================================
// Server Actions
// ============================================================================

export interface GenerateInsightResult {
  ok: boolean;
  error?: string;
}

/**
 * توليد رؤية جديدة (ملخص تنفيذي) بناءً على الاحياء المتوفرة في المنظمة.
 * يعتمد على الفولباك الى القوالب عند عدم توفر LLM.
 */
export async function generateInsightAction(): Promise<GenerateInsightResult> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { ok: false, error: "غير مصرح" };
    }

    const org = await getOrgContext(user.id);
    if (!org?.organization_id) {
      return { ok: false, error: "لا توجد منظمة" };
    }

    // 1) جلب الاحياء مع الدرجات
    const neighborhoodsResult = await getNeighborhoods(
      org.organization_id,
      undefined,
      { page: 1, per_page: 50 },
      { field: "name_ar", direction: "asc" },
    );

    const neighborhoods: NeighborhoodMarketData[] = neighborhoodsResult.data.map(
      toNeighborhoodMarketData,
    );

    if (neighborhoods.length === 0) {
      return {
        ok: false,
        error: "لا توجد بيانات احياء كافية لتوليد رؤية",
      };
    }

    // 2) تجميع المدخلات والتوليد
    const cityName = neighborhoodsResult.data[0]?.city?.name_ar ?? "جدة";
    const now = new Date();
    const monthsAr = [
      "يناير",
      "فبراير",
      "مارس",
      "ابريل",
      "مايو",
      "يونيو",
      "يوليو",
      "اغسطس",
      "سبتمبر",
      "اكتوبر",
      "نوفمبر",
      "ديسمبر",
    ];
    const periodLabel = `${monthsAr[now.getMonth()]} ${now.getFullYear()}`;

    const input: SummaryGeneratorInput = {
      city_name_ar: cityName,
      period_label: periodLabel,
      neighborhoods,
    };

    const output = await generateExecutiveSummaryInsight(input);

    // 3) حفظ الرؤية
    const { error: insertError } = await supabase
      .from("generated_insights")
      .insert({
        organization_id: org.organization_id,
        created_by: user.id,
        type: "executive_summary",
        title: output.title,
        content: output.content,
        data: toJsonb(output.metadata),
        neighborhood_id: null,
        status: "published" as InsightStatus,
      });

    if (insertError) {
      console.error("[generateInsightAction] insert failed:", insertError);
      return { ok: false, error: "فشل حفظ الرؤية في قاعدة البيانات" };
    }

    revalidatePath("/insights");
    return { ok: true };
  } catch (err) {
    console.error("[generateInsightAction]", err);
    return { ok: false, error: "فشل توليد الرؤية" };
  }
}
