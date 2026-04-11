import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AlertTriangle, TrendingUp, TrendingDown, Info, Clock, Bell } from "lucide-react";
import type { Alert, AlertType, AlertStatus } from "@/types/database";

type AlertSeverity = "critical" | "warning" | "info" | "opportunity";

interface AlertCardProps {
  alert: Alert & { unread_count?: number };
  className?: string;
}

const severityConfig: Record<
  AlertSeverity,
  { icon: React.ElementType; color: string; badge: string; badgeClass: string }
> = {
  critical: {
    icon: AlertTriangle,
    color: "border-l-rose-500",
    badge: "حرج",
    badgeClass: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
  },
  warning: {
    icon: TrendingDown,
    color: "border-l-amber-500",
    badge: "تحذير",
    badgeClass: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  info: {
    icon: Info,
    color: "border-l-blue-500",
    badge: "معلومة",
    badgeClass: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  opportunity: {
    icon: TrendingUp,
    color: "border-l-emerald-500",
    badge: "فرصة",
    badgeClass:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
};

const typeToSeverity: Record<AlertType, AlertSeverity> = {
  price_change: "warning",
  new_transaction: "info",
  score_change: "warning",
  phase_change: "critical",
  signal_detected: "opportunity",
  custom: "info",
};

const typeLabels: Record<AlertType, string> = {
  price_change: "تغير سعري",
  new_transaction: "صفقة جديدة",
  score_change: "تغير في التقييم",
  phase_change: "تغير في مرحلة السوق",
  signal_detected: "إشارة جديدة",
  custom: "تنبيه مخصص",
};

const statusLabels: Record<AlertStatus, string> = {
  active: "نشط",
  paused: "معطل",
  expired: "منتهي",
};

function formatTimestamp(value: string | null | undefined): string {
  if (!value) return "";
  try {
    return new Date(value).toLocaleDateString("ar-SA");
  } catch {
    return "";
  }
}

export function AlertCard({ alert, className }: AlertCardProps) {
  const severity = typeToSeverity[alert.type] ?? "info";
  const config = severityConfig[severity];
  const Icon = config.icon;
  const description = typeLabels[alert.type] ?? "تنبيه";
  const timestamp = formatTimestamp(alert.created_at);
  const unread = alert.unread_count ?? 0;

  return (
    <div
      className={cn(
        "rounded-lg border-l-4 border bg-card p-4 shadow-sm hover:shadow-md transition-shadow",
        config.color,
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <Icon className="h-4 w-4 shrink-0" />
          <h4 className="font-semibold text-sm truncate">{alert.name}</h4>
        </div>
        <Badge
          variant="outline"
          className={cn("text-[10px] font-bold shrink-0", config.badgeClass)}
        >
          {config.badge}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed mb-2">{description}</p>
      <div className="flex items-center gap-3 text-[11px] text-muted-foreground flex-wrap">
        <span className="font-medium">{statusLabels[alert.status] ?? alert.status}</span>
        {timestamp && (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {timestamp}
          </span>
        )}
        {unread > 0 && (
          <span className="flex items-center gap-1 text-primary">
            <Bell className="h-3 w-3" />
            {unread} غير مقروء
          </span>
        )}
      </div>
    </div>
  );
}
