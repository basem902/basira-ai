import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { MemoCard } from "@/components/memos/memo-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Plus, SlidersHorizontal, LineChart } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getMemos, type InvestmentMemoWithNeighborhood } from "@/services/memos.service";

export const dynamic = "force-dynamic";

const RECOMMENDATION_MAP: Record<string, "buy" | "hold" | "sell" | "watch"> = {
  buy: "buy",
  شراء: "buy",
  hold: "hold",
  احتفاظ: "hold",
  sell: "sell",
  بيع: "sell",
  watch: "watch",
  مراقبة: "watch",
};

function mapRecommendation(value: string | null): "buy" | "hold" | "sell" | "watch" {
  if (!value) return "watch";
  const normalized = value.trim().toLowerCase();
  return RECOMMENDATION_MAP[normalized] ?? RECOMMENDATION_MAP[value] ?? "watch";
}

function deriveScore(memo: InvestmentMemoWithNeighborhood): number {
  if (typeof memo.expected_roi === "number" && Number.isFinite(memo.expected_roi)) {
    return Math.max(0, Math.min(100, Math.round(memo.expected_roi)));
  }
  return 0;
}

function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat("ar", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export default async function MemosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let organizationId: string | null = null;
  if (user) {
    const { data: membership } = await supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();
    organizationId = membership?.organization_id ?? null;
  }

  let memos: InvestmentMemoWithNeighborhood[] = [];
  let errored = false;

  if (organizationId) {
    try {
      const result = await getMemos(organizationId);
      memos = result.data;
    } catch (err) {
      console.error("[investment-memos] getMemos failed:", err);
      errored = true;
    }
  } else {
    errored = true;
  }

  return (
    <div className="flex flex-col gap-6 h-full pb-10">
      <PageHeader
        title="مذكرات الاستثمار"
        description="ملخصات مكثفة مدعومة ببيانات لفرص الاستثمار المتاحة لمساعدتك في اتخاذ قرارات سريعة ومبنية على أرقام."
      >
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2">
            <SlidersHorizontal className="h-4 w-4" />
            فلترة
          </Button>
          <Link
            href="/investment-memos/new"
            className={buttonVariants({ className: "gap-2" })}
          >
            <Plus className="h-4 w-4" />
            صياغة مذكرة جديدة
          </Link>
        </div>
      </PageHeader>

      {errored ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          حدث خطأ أثناء تحميل مذكرات الاستثمار
        </div>
      ) : memos.length === 0 ? (
        <EmptyState
          icon={LineChart}
          title="لا توجد مذكرات استثمارية بعد"
          description="ابدأ بصياغة أول مذكرة استثمارية لتوثيق تحليلاتك وقراراتك حول الفرص العقارية المتاحة."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {memos.map((memo) => (
            <MemoCard
              key={memo.id}
              id={memo.id}
              title={memo.title}
              neighborhood={memo.neighborhood?.name_ar ?? memo.neighborhood?.name ?? "—"}
              recommendation={mapRecommendation(memo.recommendation)}
              score={deriveScore(memo)}
              createdAt={formatDate(memo.created_at)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
