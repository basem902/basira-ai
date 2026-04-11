import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type MarketPhase = "rising" | "stable" | "overheated" | "weak" | "early_opportunity";

interface MarketPhaseBadgeProps {
  phase: MarketPhase;
  className?: string;
}

const phaseConfig: Record<MarketPhase, { label: string; className: string }> = {
  rising: {
    label: "صاعد",
    className: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
  },
  stable: {
    label: "مستقر",
    className: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
  },
  overheated: {
    label: "محموم",
    className: "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800",
  },
  weak: {
    label: "ضعيف",
    className: "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800",
  },
  early_opportunity: {
    label: "فرصة مبكرة",
    className: "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-900/30 dark:text-violet-400 dark:border-violet-800",
  },
};

export function MarketPhaseBadge({ phase, className }: MarketPhaseBadgeProps) {
  const config = phaseConfig[phase];
  return (
    <Badge variant="outline" className={cn("font-semibold text-[11px] border", config.className, className)}>
      {config.label}
    </Badge>
  );
}
