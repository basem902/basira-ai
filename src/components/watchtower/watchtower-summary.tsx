import { Shield, TrendingUp, AlertTriangle, Zap } from "lucide-react";

interface WatchtowerSummaryData {
  total_alerts: number;
  active_alerts: number;
  total_events: number;
  unread_events: number;
  alerts_by_type?: Record<string, number>;
}

interface WatchtowerSummaryProps {
  summary: WatchtowerSummaryData;
}

export function WatchtowerSummary({ summary }: WatchtowerSummaryProps) {
  const summaryItems = [
    {
      icon: AlertTriangle,
      label: "تنبيهات نشطة",
      value: String(summary.active_alerts ?? 0),
      color: "text-amber-500 bg-amber-500/10",
    },
    {
      icon: Zap,
      label: "أحداث جديدة",
      value: String(summary.unread_events ?? 0),
      color: "text-emerald-500 bg-emerald-500/10",
    },
    {
      icon: TrendingUp,
      label: "إجمالي الأحداث",
      value: String(summary.total_events ?? 0),
      color: "text-blue-500 bg-blue-500/10",
    },
    {
      icon: Shield,
      label: "إجمالي التنبيهات",
      value: String(summary.total_alerts ?? 0),
      color: "text-violet-500 bg-violet-500/10",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {summaryItems.map((item, i) => (
        <div
          key={i}
          className="rounded-xl border bg-card p-4 shadow-sm flex flex-col items-center text-center hover:shadow-md transition-shadow"
        >
          <div
            className={`h-10 w-10 rounded-full flex items-center justify-center mb-3 ${item.color}`}
          >
            <item.icon className="h-5 w-5" />
          </div>
          <span className="text-2xl font-bold">{item.value}</span>
          <span className="text-xs text-muted-foreground mt-1">{item.label}</span>
        </div>
      ))}
    </div>
  );
}
