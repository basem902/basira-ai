import { cn } from "@/lib/utils";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

interface TrendIndicatorProps {
  direction: "up" | "down" | "neutral";
  value?: string | number;
  label?: string;
  className?: string;
  size?: "sm" | "md";
}

export function TrendIndicator({ direction, value, label, className, size = "sm" }: TrendIndicatorProps) {
  const iconSize = size === "sm" ? "h-3 w-3" : "h-4 w-4";
  const textSize = size === "sm" ? "text-xs" : "text-sm";

  const colors = {
    up: "text-emerald-500",
    down: "text-rose-500",
    neutral: "text-muted-foreground",
  };

  const icons = {
    up: <ArrowUpRight className={iconSize} />,
    down: <ArrowDownRight className={iconSize} />,
    neutral: <Minus className={iconSize} />,
  };

  return (
    <span className={cn("inline-flex items-center gap-1", colors[direction], textSize, className)}>
      {icons[direction]}
      {value !== undefined && <span className="dir-ltr font-medium">{value}</span>}
      {label && <span className="text-muted-foreground font-normal">{label}</span>}
    </span>
  );
}
