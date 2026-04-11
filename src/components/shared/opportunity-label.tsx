import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";

type OpportunityLevel = "low" | "medium" | "high" | "exceptional";

interface OpportunityLabelProps {
  level: OpportunityLevel;
  showIcon?: boolean;
  className?: string;
}

const opportunityConfig: Record<OpportunityLevel, { label: string; className: string }> = {
  low: {
    label: "محدودة",
    className: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/40 dark:text-slate-400 dark:border-slate-700",
  },
  medium: {
    label: "متوسطة",
    className: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
  },
  high: {
    label: "عالية",
    className: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
  },
  exceptional: {
    label: "استثنائية",
    className: "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-900/30 dark:text-violet-400 dark:border-violet-800",
  },
};

export function OpportunityLabel({ level, showIcon = false, className }: OpportunityLabelProps) {
  const config = opportunityConfig[level];
  return (
    <Badge variant="outline" className={cn("font-semibold text-[11px] border gap-1", config.className, className)}>
      {showIcon && <Sparkles className="h-3 w-3" />}
      فرصة {config.label}
    </Badge>
  );
}
