import { PageHeader } from "@/components/shared/page-header";
import { MemoSection } from "@/components/memos/memo-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Share2, MapPin, Calendar, TrendingUp, Building2 } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMemoById, type InvestmentMemoWithNeighborhood } from "@/services/memos.service";

export const dynamic = "force-dynamic";

const RECOMMENDATION_LABEL: Record<string, string> = {
  buy: "شراء",
  hold: "احتفاظ",
  sell: "بيع",
  watch: "مراقبة",
};

function recommendationLabel(value: string | null): string {
  if (!value) return "—";
  const normalized = value.trim().toLowerCase();
  return RECOMMENDATION_LABEL[normalized] ?? value;
}

function deriveScore(memo: InvestmentMemoWithNeighborhood): number {
  if (typeof memo.expected_roi === "number" && Number.isFinite(memo.expected_roi)) {
    return Math.max(0, Math.min(100, Math.round(memo.expected_roi)));
  }
  return 0;
}

function formatMonth(value: string): string {
  try {
    return new Intl.DateTimeFormat("ar", {
      month: "long",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

type SectionItem = { title: string; content: string; highlight?: boolean };

function buildSections(memo: InvestmentMemoWithNeighborhood): SectionItem[] {
  const sections: SectionItem[] = [];
  if (memo.content && memo.content.trim().length > 0) {
    sections.push({
      title: "الملخص التنفيذي",
      content: memo.content,
      highlight: true,
    });
  }

  const financialLines: string[] = [];
  if (typeof memo.investment_amount === "number") {
    financialLines.push(`• مبلغ الاستثمار: ${memo.investment_amount.toLocaleString("ar")} ر.س`);
  }
  if (typeof memo.expected_roi === "number") {
    financialLines.push(`• العائد المتوقع: ${memo.expected_roi}%`);
  }
  if (memo.risk_level) {
    financialLines.push(`• مستوى المخاطر: ${memo.risk_level}`);
  }
  if (financialLines.length > 0) {
    sections.push({
      title: "المؤشرات المالية",
      content: financialLines.join("\n"),
    });
  }

  if (memo.recommendation) {
    sections.push({
      title: "التوصية والخلاصة",
      content: `التوصية: ${recommendationLabel(memo.recommendation)}`,
      highlight: true,
    });
  }

  return sections;
}

export default async function MemoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  const organizationId = membership?.organization_id ?? null;
  if (!organizationId) {
    notFound();
  }

  let memo: InvestmentMemoWithNeighborhood;
  try {
    memo = await getMemoById(id, organizationId);
  } catch (err) {
    console.error("[investment-memos] getMemoById failed:", err);
    notFound();
  }

  if (!memo) {
    notFound();
  }

  const sections = buildSections(memo);

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <PageHeader title="تفاصيل المذكرة الاستثمارية">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2">
            <Share2 className="h-4 w-4" /> مشاركة
          </Button>
          <Button size="sm" className="gap-2">
            <Download className="h-4 w-4" /> تصدير PDF
          </Button>
        </div>
      </PageHeader>

      <div className="rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-8 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 font-bold">
            {recommendationLabel(memo.recommendation)}
          </Badge>
          <Badge variant="outline" className="gap-1">
            <TrendingUp className="h-3 w-3" /> {deriveScore(memo)}/100
          </Badge>
        </div>
        <h1 className="text-xl md:text-2xl font-bold leading-relaxed mb-3">{memo.title}</h1>
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4" /> {memo.neighborhood?.name_ar ?? memo.neighborhood?.name ?? "—"}
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="h-4 w-4" /> {formatMonth(memo.created_at)}
          </span>
          <span className="flex items-center gap-1">
            <Building2 className="h-4 w-4" /> بصيرة AI
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {sections.map((section, i) => (
          <MemoSection
            key={i}
            title={section.title}
            content={section.content}
            highlight={section.highlight}
          />
        ))}
      </div>
    </div>
  );
}
