import { ScoreBadge } from "@/components/shared/score-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowUpRight, ArrowDownRight, Minus, MapPin, Activity, Tag } from "lucide-react";
import Link from "next/link";
import type { NeighborhoodWithScores, MarketPhase } from "@/types/database";

interface NeighborhoodCardsProps {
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

function formatScore(score: number | null | undefined): number {
  if (score == null) return 0;
  return Math.round((score / 10) * 10) / 10;
}

export function NeighborhoodCards({ neighborhoods }: NeighborhoodCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
      {neighborhoods.map((area) => {
        const phase = area.market_phase?.phase ?? null;
        const phaseLabel = getPhaseLabel(phase);
        const trend = getTrend(phase);
        const score = formatScore(area.area_score?.overall_score);
        const liquidity = area.area_score?.liquidity_score ?? 0;

        return (
          <Link href={`/intelligence/neighborhoods/${area.id}`} key={area.id}>
            <Card className="hover:shadow-md transition-shadow h-full">
              <CardContent className="p-4 flex flex-col gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{area.name_ar || area.name}</h3>
                    <div className="flex items-center text-xs text-muted-foreground mt-1 gap-1">
                      <MapPin className="h-3 w-3" /> {area.city?.name_ar || area.city?.name || ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <ScoreBadge score={score} max={10} />
                    {trend === "up" && <ArrowUpRight className="h-4 w-4 text-emerald-500" />}
                    {trend === "down" && <ArrowDownRight className="h-4 w-4 text-rose-500" />}
                    {trend === "neutral" && <Minus className="h-4 w-4 text-muted-foreground" />}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Badge variant="secondary" className="text-[10px] w-fit rounded-md bg-opacity-50">
                    {phaseLabel}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm pt-4 border-t mt-auto">
                  <div className="flex flex-col gap-1.5">
                    <div className="text-muted-foreground text-xs flex items-center gap-1">
                      <Tag className="h-3 w-3" /> الفرصة
                    </div>
                    <div className="font-medium dir-ltr text-right">
                      {Math.round(area.area_score?.opportunity_score ?? 0)} / 100
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="text-muted-foreground text-xs flex items-center gap-1">
                      <Activity className="h-3 w-3" /> السيولة
                    </div>
                    <div className="font-medium me-4">{Math.round(liquidity)} / 100</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
