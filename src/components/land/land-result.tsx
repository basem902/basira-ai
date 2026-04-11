import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  AlertTriangle,
  DollarSign,
  MapPin,
  Layers,
  TrendingUp,
} from "lucide-react";
import type { LandAssessmentOutput } from "@/types/reports";

interface LandResultProps {
  result: LandAssessmentOutput;
}

const recommendationTone: Record<
  LandAssessmentOutput["recommendation"],
  string
> = {
  buy: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  negotiate:
    "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400",
  hold: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  avoid: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
};

export function LandResult({ result }: LandResultProps) {
  const score = Math.round(result.scores?.overall_score ?? 0);
  const fairValue = result.fair_value?.toLocaleString("en-US") ?? "0";
  const pricePerSqm =
    result.fair_price_per_sqm?.toLocaleString("en-US") ?? "0";

  return (
    <div className="space-y-4">
      <Card className="border-primary/30">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              نتائج التقييم
            </CardTitle>
            <Badge
              className={
                recommendationTone[result.recommendation] ??
                "bg-muted text-muted-foreground"
              }
            >
              {result.recommendation_ar}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="p-4 rounded-lg bg-muted/30 border text-center">
              <TrendingUp className="h-4 w-4 text-primary mx-auto mb-2" />
              <p className="text-xl font-bold">{score}/100</p>
              <p className="text-xs text-muted-foreground">درجة الجدوى</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/30 border text-center">
              <DollarSign className="h-4 w-4 text-emerald-500 mx-auto mb-2" />
              <p className="text-xl font-bold dir-ltr">{fairValue}</p>
              <p className="text-xs text-muted-foreground">
                القيمة التقديرية (ر.س)
              </p>
            </div>
            <div className="p-4 rounded-lg bg-muted/30 border text-center">
              <Layers className="h-4 w-4 text-violet-500 mx-auto mb-2" />
              <p className="text-xl font-bold dir-ltr">{pricePerSqm}</p>
              <p className="text-xs text-muted-foreground">سعر المتر (ر.س)</p>
            </div>
          </div>

          {result.summary_ar && (
            <div className="mb-6 p-4 rounded-lg border bg-primary/5">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {result.summary_ar}
              </p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="p-4 rounded-lg border bg-emerald-50/50 dark:bg-emerald-900/10">
              <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
                <CheckCircle className="h-4 w-4 text-emerald-500" /> نقاط القوة
              </h4>
              {result.strengths && result.strengths.length > 0 ? (
                <ul className="space-y-2">
                  {result.strengths.map((s, i) => (
                    <li
                      key={i}
                      className="text-xs text-muted-foreground flex items-start gap-2"
                    >
                      <span className="text-emerald-500 mt-0.5">●</span> {s}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">
                  لا توجد نقاط قوة بارزة
                </p>
              )}
            </div>
            <div className="p-4 rounded-lg border bg-amber-50/50 dark:bg-amber-900/10">
              <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-amber-500" /> المخاطر
              </h4>
              {result.risks && result.risks.length > 0 ? (
                <ul className="space-y-2">
                  {result.risks.map((r, i) => (
                    <li
                      key={i}
                      className="text-xs text-muted-foreground flex items-start gap-2"
                    >
                      <span className="text-amber-500 mt-0.5">●</span> {r}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">
                  لا توجد مخاطر مرصودة
                </p>
              )}
            </div>
          </div>

          {result.financial_analysis && (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="p-3 rounded-lg border bg-muted/20 text-center">
                <p className="text-xs text-muted-foreground mb-1">
                  التكلفة الإجمالية
                </p>
                <p className="text-sm font-bold dir-ltr">
                  {result.financial_analysis.total_cost.toLocaleString("en-US")}
                </p>
              </div>
              <div className="p-3 rounded-lg border bg-muted/20 text-center">
                <p className="text-xs text-muted-foreground mb-1">
                  الإيرادات المتوقعة
                </p>
                <p className="text-sm font-bold dir-ltr">
                  {result.financial_analysis.expected_revenue.toLocaleString(
                    "en-US"
                  )}
                </p>
              </div>
              <div className="p-3 rounded-lg border bg-muted/20 text-center">
                <p className="text-xs text-muted-foreground mb-1">
                  صافي الربح
                </p>
                <p className="text-sm font-bold dir-ltr">
                  {result.financial_analysis.net_profit.toLocaleString("en-US")}
                </p>
              </div>
              <div className="p-3 rounded-lg border bg-muted/20 text-center">
                <p className="text-xs text-muted-foreground mb-1">
                  العائد على الاستثمار
                </p>
                <p className="text-sm font-bold dir-ltr">
                  {result.financial_analysis.roi_pct}%
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
