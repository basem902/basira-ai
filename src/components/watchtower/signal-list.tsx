import { Activity, Bell, BellOff, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AlertEvent, Alert } from "@/types/database";

type EventWithAlert = AlertEvent & { alert?: Pick<Alert, "name" | "type"> | null };

interface SignalListProps {
  signals: EventWithAlert[];
  className?: string;
}

function formatTimestamp(value: string | null | undefined): string {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString("ar-SA");
  } catch {
    return "";
  }
}

function extractTitle(event: EventWithAlert): string {
  if (event.alert?.name) return event.alert.name;
  const data = event.data as Record<string, unknown> | undefined;
  if (data && typeof data.title === "string") return data.title;
  if (data && typeof data.message === "string") return data.message;
  return "حدث تنبيه";
}

function extractSummary(event: EventWithAlert): string {
  const data = event.data as Record<string, unknown> | undefined;
  if (data && typeof data.message === "string") return data.message;
  if (data && typeof data.description === "string") return data.description;
  return "";
}

export function SignalList({ signals, className }: SignalListProps) {
  return (
    <div className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {signals.map((signal) => {
        const title = extractTitle(signal);
        const summary = extractSummary(signal);
        const timestamp = formatTimestamp(signal.triggered_at);
        const Icon = signal.is_read ? BellOff : Bell;
        return (
          <div
            key={signal.id}
            className="flex items-start gap-3 p-3 rounded-lg border bg-background hover:bg-muted/30 transition-colors"
          >
            <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Icon className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{title}</p>
              {summary && (
                <p className="text-xs text-muted-foreground truncate">{summary}</p>
              )}
              {timestamp && (
                <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1">
                  <Clock className="h-3 w-3" />
                  {timestamp}
                </p>
              )}
            </div>
            <div
              className={cn(
                "text-xs font-medium",
                signal.is_read ? "text-muted-foreground" : "text-emerald-500"
              )}
            >
              <Activity className="h-4 w-4" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
