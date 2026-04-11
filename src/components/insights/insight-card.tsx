import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, Calendar, MapPin, TrendingUp, AlertTriangle, Brain, FileText, ClipboardCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GeneratedInsight, InsightType } from "@/types/database";

interface InsightCardProps {
  insight: GeneratedInsight;
  neighborhoodName?: string;
  className?: string;
}

interface TypeConfig {
  icon: React.ElementType;
  color: string;
  badge: string;
  badgeClass: string;
}

const typeConfig: Record<InsightType, TypeConfig> = {
  investment_memo: {
    icon: Lightbulb,
    color: "text-emerald-500",
    badge: "مذكرة استثمارية",
    badgeClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  executive_summary: {
    icon: FileText,
    color: "text-blue-500",
    badge: "ملخص تنفيذي",
    badgeClass: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  neighborhood_diagnosis: {
    icon: Brain,
    color: "text-violet-500",
    badge: "تشخيص الحي",
    badgeClass: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
  },
  pricing_narrative: {
    icon: TrendingUp,
    color: "text-amber-500",
    badge: "تفسير التسعير",
    badgeClass: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  feasibility_summary: {
    icon: ClipboardCheck,
    color: "text-cyan-500",
    badge: "ملخص جدوى",
    badgeClass: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
  },
};

const fallbackConfig: TypeConfig = {
  icon: AlertTriangle,
  color: "text-muted-foreground",
  badge: "رؤية",
  badgeClass: "bg-muted text-muted-foreground",
};

function formatArabicDate(iso: string | null): string | undefined {
  if (!iso) return undefined;
  try {
    return new Intl.DateTimeFormat("ar-SA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return undefined;
  }
}

function extractConfidence(data: GeneratedInsight["data"]): number | undefined {
  if (!data || typeof data !== "object") return undefined;
  const score = (data as { confidence_score?: unknown }).confidence_score;
  if (typeof score === "number" && score > 0) return Math.round(score);
  return undefined;
}

export function InsightCard({ insight, neighborhoodName, className }: InsightCardProps) {
  const config = typeConfig[insight.type] ?? fallbackConfig;
  const Icon = config.icon;
  const title = insight.title_ar ?? insight.title;
  const summary = insight.content_ar ?? insight.content;
  const date = formatArabicDate(insight.created_at);
  const confidence = extractConfidence(insight.data);

  return (
    <Card className={cn("hover:shadow-lg transition-all duration-200 group", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center bg-muted/50", config.color)}>
              <Icon className="h-4 w-4" />
            </div>
            <Badge variant="outline" className={cn("text-[10px] font-bold", config.badgeClass)}>
              {config.badge}
            </Badge>
          </div>
          {confidence !== undefined && (
            <span className="text-[11px] text-muted-foreground font-medium">
              ثقة {confidence}%
            </span>
          )}
        </div>
        <CardTitle className="text-base mt-3 leading-relaxed">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-sm text-muted-foreground leading-relaxed mb-3 line-clamp-3">{summary}</p>
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          {neighborhoodName && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {neighborhoodName}</span>}
          {date && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {date}</span>}
        </div>
      </CardContent>
    </Card>
  );
}
