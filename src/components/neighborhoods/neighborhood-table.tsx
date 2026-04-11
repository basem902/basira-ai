import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowUpRight, ArrowDownRight, Minus, Eye } from "lucide-react";
import { ScoreBadge } from "@/components/shared/score-badge";
import Link from "next/link";
import type { NeighborhoodWithScores, MarketPhase } from "@/types/database";

interface NeighborhoodTableProps {
  neighborhoods: NeighborhoodWithScores[];
}

const PHASE_LABELS: Record<MarketPhase, string> = {
  rising: "نمو متسارع",
  stable: "مستقر",
  overheated: "تشبع",
  weak: "تصحيح",
  early_opportunity: "فرصة مقبلة",
};

function getPhaseLabel(phase: MarketPhase | null | undefined): string {
  if (!phase) return "غير محدد";
  return PHASE_LABELS[phase] ?? "غير محدد";
}

function getTrend(phase: MarketPhase | null | undefined): "up" | "down" | "neutral" {
  if (phase === "rising" || phase === "early_opportunity") return "up";
  if (phase === "weak" || phase === "overheated") return "down";
  return "neutral";
}

function getPhaseClass(phaseLabel: string): string {
  switch (phaseLabel) {
    case "نمو متسارع":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400";
    case "فرصة مقبلة":
      return "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400";
    case "تصحيح":
    case "تشبع":
      return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400";
    default:
      return "bg-muted";
  }
}

function formatScore(score: number | null | undefined): number {
  if (score == null) return 0;
  return Math.round((score / 10) * 10) / 10;
}

export function NeighborhoodTable({ neighborhoods }: NeighborhoodTableProps) {
  return (
    <div className="rounded-xl border bg-card shadow-sm overflow-hidden hidden md:block">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="w-[200px]">الحي</TableHead>
            <TableHead>التقييم (الزخم)</TableHead>
            <TableHead>مرحلة السوق</TableHead>
            <TableHead className="text-end w-[180px]">درجة الفرصة</TableHead>
            <TableHead>السيولة</TableHead>
            <TableHead className="text-end"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {neighborhoods.map((area) => {
            const phase = area.market_phase?.phase ?? null;
            const phaseLabel = getPhaseLabel(phase);
            const trend = getTrend(phase);
            const score = formatScore(area.area_score?.overall_score);
            const opportunity = Math.round(area.area_score?.opportunity_score ?? 0);
            const liquidity = Math.round(area.area_score?.liquidity_score ?? 0);

            return (
              <TableRow key={area.id}>
                <TableCell className="font-medium">
                  <div>{area.name_ar || area.name}</div>
                  <div className="text-xs text-muted-foreground me-0.5">
                    {area.city?.name_ar || area.city?.name || ""}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <ScoreBadge score={score} max={10} />
                    {trend === "up" && <ArrowUpRight className="h-4 w-4 text-emerald-500" />}
                    {trend === "down" && <ArrowDownRight className="h-4 w-4 text-rose-500" />}
                    {trend === "neutral" && <Minus className="h-4 w-4 text-muted-foreground" />}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={getPhaseClass(phaseLabel)}>
                    {phaseLabel}
                  </Badge>
                </TableCell>
                <TableCell className="dir-ltr text-end font-medium">{opportunity} / 100</TableCell>
                <TableCell>{liquidity} / 100</TableCell>
                <TableCell className="text-end">
                  <Link
                    href={`/intelligence/neighborhoods/${area.id}`}
                    className="text-sm text-primary hover:underline font-medium inline-flex items-center gap-2"
                  >
                    التفاصيل <Eye className="h-4 w-4" />
                  </Link>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
