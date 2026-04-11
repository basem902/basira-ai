export const dynamic = "force-dynamic";

import { PageHeader } from "@/components/shared/page-header";
import { InsightCard } from "@/components/insights/insight-card";
import { GenerateInsightButton } from "@/components/insights/generate-insight-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Brain, Lightbulb, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getInsights } from "@/services/insights.service";
import type { GeneratedInsight } from "@/types/database";

export default async function InsightsPage() {
  let insights: GeneratedInsight[] = [];
  let loadError: string | null = null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: membership } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      const organizationId = membership?.organization_id ?? null;

      if (organizationId) {
        const result = await getInsights(organizationId);
        insights = result.data;
      }
    }
  } catch (err) {
    console.error("[insights/page] failed to load insights:", err);
    loadError = "حدث خطأ أثناء تحميل الرؤى";
  }

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <PageHeader
        title="رؤى الذكاء الاصطناعي"
        description="استنتاجات وتوصيات مولدة تلقائياً من محرك بصيرة بناءً على تحليل شامل لبيانات سوق جدة العقاري."
      >
        <GenerateInsightButton />
      </PageHeader>

      <div className="flex items-center gap-3 p-4 rounded-xl bg-primary/5 border border-primary/10">
        <Brain className="h-5 w-5 text-primary shrink-0" />
        <p className="text-sm text-muted-foreground">
          تم تحليل <span className="font-bold text-foreground">2,400+ صفقة</span> و<span className="font-bold text-foreground">12 حي</span> في جدة لتوليد الرؤى التالية. آخر تحديث: اليوم.
        </p>
      </div>

      {loadError ? (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-destructive/5 border border-destructive/20 text-destructive">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <p className="text-sm font-medium">{loadError}</p>
        </div>
      ) : insights.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="لا توجد رؤى متاحة بعد"
          description="سيقوم محرك بصيرة بتوليد رؤى وتوصيات استثمارية فور توفر بيانات كافية من السوق. حاول تحديث الرؤى بعد قليل."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {insights.map((insight) => (
            <InsightCard key={insight.id} insight={insight} />
          ))}
        </div>
      )}
    </div>
  );
}
