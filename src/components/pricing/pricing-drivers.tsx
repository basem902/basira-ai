import {
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  ThumbsUp,
  TrendingUp,
  TrendingDown,
  Flame,
  PackageX,
  ScaleIcon,
  ArrowDown,
  ArrowUp,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import type { PricingSignal, PricingSignalType, SignalSeverity } from "@/types/database";

interface PricingDriversProps {
  signals: PricingSignal[];
}

type DriverImpact = "positive" | "negative" | "neutral";

const SIGNAL_META: Record<
  PricingSignalType,
  { label: string; icon: LucideIcon; impact: DriverImpact }
> = {
  price_surge: { label: "ارتفاع حاد في الأسعار", icon: TrendingUp, impact: "positive" },
  price_drop: { label: "هبوط في الأسعار", icon: TrendingDown, impact: "negative" },
  high_demand: { label: "طلب مرتفع على العقارات", icon: Flame, impact: "positive" },
  low_supply: { label: "شح في المعروض", icon: PackageX, impact: "positive" },
  price_correction: { label: "تصحيح سعري", icon: ScaleIcon, impact: "neutral" },
  undervalued: { label: "أسعار دون القيمة العادلة", icon: ArrowDown, impact: "positive" },
  overvalued: { label: "أسعار فوق القيمة العادلة", icon: ArrowUp, impact: "negative" },
};

const SEVERITY_MULTIPLIER: Record<SignalSeverity, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

function formatValue(impact: DriverImpact, value: number): string {
  const sign = impact === "negative" ? "-" : impact === "positive" ? "+" : "";
  const rounded = Math.abs(Math.round(value * 10) / 10);
  return `${sign}${rounded}%`;
}

export function PricingDrivers({ signals }: PricingDriversProps) {
  if (!signals || signals.length === 0) {
    return (
      <div className="rounded-xl border bg-card shadow-sm flex flex-col p-6 h-full">
        <h3 className="font-semibold mb-6 text-lg">مُحركات التسعير الفعالة</h3>
        <EmptyState
          icon={Sparkles}
          title="لا توجد محركات تسعير نشطة"
          description="لم يتم رصد إشارات تسعير مؤثرة في هذا الحي حالياً. سيقوم محرك بصيرة بتحديث المحركات تلقائياً عند ظهور إشارات جديدة."
        />
      </div>
    );
  }

  const drivers = signals.slice(0, 6).map((s) => {
    const meta = SIGNAL_META[s.signal_type] ?? {
      label: s.description_ar ?? s.description ?? "إشارة تسعير",
      icon: ThumbsUp,
      impact: "neutral" as DriverImpact,
    };
    const name = s.description_ar ?? s.description ?? meta.label;
    const multiplier = SEVERITY_MULTIPLIER[s.severity] ?? 1;
    const displayValue = Math.abs(s.value) > 0 ? s.value : multiplier;
    return {
      id: s.id,
      name,
      impact: meta.impact,
      icon: meta.icon,
      value: formatValue(meta.impact, displayValue),
    };
  });

  return (
    <div className="rounded-xl border bg-card shadow-sm flex flex-col p-6 h-full">
      <h3 className="font-semibold mb-6 text-lg">مُحركات التسعير الفعالة</h3>
      <p className="text-sm text-muted-foreground mb-6">
        أهم العوامل المؤثرة على التقييم في هذه النقطة الجغرافية مقارنة بالمتوسط العام:
      </p>

      <div className="space-y-4 flex-1 mt-2">
        {drivers.map((d) => {
          const Icon = d.icon;
          return (
            <div key={d.id} className="flex items-center justify-between pb-4 border-b last:border-0 last:pb-0">
              <div className="flex items-center gap-4">
                <div
                  className={`p-2 rounded-lg border ${
                    d.impact === "positive"
                      ? "bg-emerald-50 border-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-800"
                      : d.impact === "negative"
                      ? "bg-rose-50 border-rose-100 text-rose-700 dark:bg-rose-900/30 dark:border-rose-800"
                      : "bg-muted border-muted-foreground/20 text-muted-foreground"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium">{d.name}</span>
              </div>
              <div
                className={`font-bold flex items-center gap-1.5 dir-ltr text-sm bg-background px-3 py-1 rounded-md border shadow-sm ${
                  d.impact === "positive"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : d.impact === "negative"
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-muted-foreground"
                }`}
              >
                {d.value}
                {d.impact === "positive" && <ArrowUpRight className="h-3.5 w-3.5" />}
                {d.impact === "negative" && <ArrowDownRight className="h-3.5 w-3.5" />}
                {d.impact === "neutral" && <Minus className="h-3.5 w-3.5" />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
