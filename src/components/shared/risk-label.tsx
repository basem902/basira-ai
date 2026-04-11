import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ShieldAlert } from "lucide-react";

type RiskLevel = "low" | "medium" | "high" | "critical";

interface RiskLabelProps {
  level: RiskLevel;
  showIcon?: boolean;
  className?: string;
}

const riskConfig: Record<RiskLevel, { label: string; className: string }> = {
  low: {
    label: "منخفض",
    className: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
  },
  medium: {
    label: "متوسط",
    className: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  },
  high: {
    label: "مرتفع",
    className: "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800",
  },
  critical: {
    label: "حرج",
    className: "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800",
  },
};

export function RiskLabel({ level, showIcon = false, className }: RiskLabelProps) {
  const config = riskConfig[level];
  return (
    <Badge variant="outline" className={cn("font-semibold text-[11px] border gap-1", config.className, className)}>
      {showIcon && <ShieldAlert className="h-3 w-3" />}
      مخاطر {config.label}
    </Badge>
  );
}
