import { AlertTriangle, TrendingUp, Info } from "lucide-react";
import type { Alert, AlertEvent } from "@/types/database";

type RecentEvent = AlertEvent & { alert: Pick<Alert, "name" | "type"> };

interface WatchtowerPreviewProps {
  events?: RecentEvent[];
}

function pickVisual(type: Alert["type"]) {
  switch (type) {
    case "price_change":
    case "score_change":
      return {
        Icon: AlertTriangle,
        wrapper:
          "flex items-start gap-4 p-4 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900/50 dark:bg-rose-900/10",
        badge:
          "bg-rose-100 dark:bg-rose-900/50 p-2 rounded-full flex-shrink-0 mt-0.5",
        iconClass: "h-4 w-4 text-rose-600 dark:text-rose-400",
        title: "text-sm font-semibold text-rose-900 dark:text-rose-300",
        desc: "text-xs text-rose-700 dark:text-rose-400/80 mt-1 leading-relaxed",
      };
    case "new_transaction":
    case "signal_detected":
      return {
        Icon: TrendingUp,
        wrapper:
          "flex items-start gap-4 p-4 rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-900/10",
        badge:
          "bg-emerald-100 dark:bg-emerald-900/50 p-2 rounded-full flex-shrink-0 mt-0.5",
        iconClass: "h-4 w-4 text-emerald-600 dark:text-emerald-400",
        title: "text-sm font-semibold text-emerald-900 dark:text-emerald-300",
        desc: "text-xs text-emerald-700 dark:text-emerald-400/80 mt-1 leading-relaxed",
      };
    default:
      return {
        Icon: Info,
        wrapper: "flex items-start gap-4 p-4 rounded-xl border bg-muted/50",
        badge:
          "bg-background border p-2 rounded-full flex-shrink-0 mt-0.5 shadow-sm",
        iconClass: "h-4 w-4 text-primary",
        title: "text-sm font-semibold",
        desc: "text-xs text-muted-foreground mt-1 leading-relaxed",
      };
  }
}

function extractMessage(event: RecentEvent): string {
  const data = event.data ?? {};
  const candidates = [
    (data as Record<string, unknown>).message_ar,
    (data as Record<string, unknown>).description_ar,
    (data as Record<string, unknown>).message,
    (data as Record<string, unknown>).description,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim().length > 0) return c;
  }
  return "حدث جديد تم رصده بواسطة محرك المراقبة.";
}

export function WatchtowerPreview({ events = [] }: WatchtowerPreviewProps) {
  if (!events || events.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
        لا توجد تنبيهات حالياً
      </div>
    );
  }

  const top = events.slice(0, 3);

  return (
    <div className="space-y-4">
      {top.map((event) => {
        const visuals = pickVisual(event.alert.type);
        const Icon = visuals.Icon;
        return (
          <div key={event.id} className={visuals.wrapper}>
            <div className={visuals.badge}>
              <Icon className={visuals.iconClass} />
            </div>
            <div className="flex-1">
              <h4 className={visuals.title}>{event.alert.name}</h4>
              <p className={visuals.desc}>{extractMessage(event)}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
