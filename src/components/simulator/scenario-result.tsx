import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  Activity,
  AlertTriangle,
} from "lucide-react";
import type { SimulationResult } from "@/types/reports";

interface ScenarioResultProps {
  result: SimulationResult;
}

const phaseLabels: Record<string, string> = {
  rising: "صاعد",
  stable: "مستقر",
  overheated: "محموم",
  weak: "ضعيف",
  early_opportunity: "فرصة مبكرة",
};

function impactTone(changePct: number): {
  label: string;
  className: string;
} {
  if (changePct > 3) {
    return {
      label: "إيجابي",
      className:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    };
  }
  if (changePct < -3) {
    return {
      label: "سلبي",
      className:
        "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
    };
  }
  return {
    label: "محايد",
    className:
      "bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400",
  };
}

export function ScenarioResult({ result }: ScenarioResultProps) {
  const tone = impactTone(result.projected_change_pct);
  const scenarioTitle = result.scenario?.title ?? "محاكاة";
  const projectedPhaseLabel =
    phaseLabels[result.projected_phase] ?? result.projected_phase;

  const scores = result.projected_scores;
  const predictions: {
    label: string;
    value: string;
    direction: "up" | "down" | "flat";
  }[] = [
    {
      label: "السعر المتوقع (ر.س/م²)",
      value: result.projected_price.toLocaleString("en-US"),
      direction:
        result.projected_change_pct > 0
          ? "up"
          : result.projected_change_pct < 0
            ? "down"
            : "flat",
    },
    {
      label: "درجة الفرصة",
      value: `${Math.round(scores.opportunity_score)}/100`,
      direction: "flat",
    },
    {
      label: "مؤشر المخاطر",
      value: `${Math.round(scores.risk_score)}/100`,
      direction: scores.risk_score > 60 ? "up" : "flat",
    },
    {
      label: "درجة السيولة",
      value: `${Math.round(scores.liquidity_score)}/100`,
      direction: "flat",
    },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              نتائج المحاكاة
            </CardTitle>
            <Badge className={tone.className}>أثر {tone.label}</Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            السيناريو: {scenarioTitle} · المرحلة المتوقعة: {projectedPhaseLabel}
            {" · "}
            الثقة: {result.confidence}%
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            {predictions.map((pred, i) => (
              <div
                key={i}
                className="p-4 rounded-lg border bg-muted/20 flex items-center justify-between"
              >
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    {pred.label}
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-bold dir-ltr">
                      {pred.value}
                    </span>
                  </div>
                </div>
                {pred.direction !== "flat" && (
                  <span
                    className={`flex items-center gap-1 text-sm font-bold ${
                      pred.direction === "up"
                        ? "text-emerald-500"
                        : "text-rose-500"
                    }`}
                  >
                    {pred.direction === "up" ? (
                      <TrendingUp className="h-4 w-4" />
                    ) : (
                      <TrendingDown className="h-4 w-4" />
                    )}
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 p-4 rounded-lg border bg-primary/5">
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-2">
              <Activity className="h-4 w-4 text-primary" /> تحليل الأثر
            </h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {result.summary_ar}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              تغير تراكمي: {result.projected_change_pct > 0 ? "+" : ""}
              {result.projected_change_pct}%
            </p>
          </div>

          {result.warnings && result.warnings.length > 0 && (
            <div className="mt-4 p-4 rounded-lg border bg-amber-50/50 dark:bg-amber-900/10">
              <h4 className="font-semibold text-sm flex items-center gap-2 mb-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" /> تحذيرات
              </h4>
              <ul className="space-y-1">
                {result.warnings.map((w, i) => (
                  <li
                    key={i}
                    className="text-xs text-muted-foreground flex items-start gap-2"
                  >
                    <span className="text-amber-500 mt-0.5">●</span> {w}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.monthly_projections &&
            result.monthly_projections.length > 0 && (
              <div className="mt-6">
                <h4 className="font-semibold text-sm mb-3">
                  التوقعات الشهرية
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="text-muted-foreground">
                      <tr className="border-b">
                        <th className="text-right py-2 font-medium">الشهر</th>
                        <th className="text-right py-2 font-medium">
                          السعر المتوقع
                        </th>
                        <th className="text-right py-2 font-medium">
                          الحد الأدنى
                        </th>
                        <th className="text-right py-2 font-medium">
                          الحد الأعلى
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.monthly_projections.slice(0, 12).map((m, i) => (
                        <tr key={i} className="border-b last:border-b-0">
                          <td className="py-2 dir-ltr">{m.month}</td>
                          <td className="py-2 dir-ltr font-medium">
                            {m.projected_price.toLocaleString("en-US")}
                          </td>
                          <td className="py-2 dir-ltr text-muted-foreground">
                            {m.lower_bound.toLocaleString("en-US")}
                          </td>
                          <td className="py-2 dir-ltr text-muted-foreground">
                            {m.upper_bound.toLocaleString("en-US")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
