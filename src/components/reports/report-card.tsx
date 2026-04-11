import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Calendar, User, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import type { ReportType, ReportStatus } from "@/types/database";

interface ReportCardProps {
  id: string;
  title: string;
  type: ReportType;
  status: ReportStatus;
  createdAt: string;
  author?: string;
  sectionsCount?: number;
  className?: string;
}

const typeLabels: Record<ReportType, { label: string; class: string }> = {
  market_overview: {
    label: "تقرير سوقي",
    class: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  neighborhood_analysis: {
    label: "تحليل حي",
    class: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  investment_opportunity: {
    label: "استثماري",
    class: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
  },
  comparative: {
    label: "تحليل مقارن",
    class: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  custom: {
    label: "مخصص",
    class: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  },
};

const statusLabels: Record<ReportStatus, { label: string; class: string }> = {
  draft: {
    label: "مسودة",
    class: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  in_progress: {
    label: "قيد الاعداد",
    class: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  completed: {
    label: "مكتمل",
    class: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  published: {
    label: "منشور",
    class: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  archived: {
    label: "مؤرشف",
    class: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  },
};

export function ReportCard({ id, title, type, status, createdAt, author, sectionsCount, className }: ReportCardProps) {
  const typeEntry = typeLabels[type] ?? typeLabels.custom;
  const statusEntry = statusLabels[status] ?? statusLabels.draft;

  return (
    <Link href={`/reports/${id}`}>
      <Card className={cn("hover:shadow-lg transition-all duration-200 group cursor-pointer", className)}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex gap-2">
              <Badge variant="outline" className={cn("text-[10px] font-bold", typeEntry.class)}>
                {typeEntry.label}
              </Badge>
              <Badge variant="outline" className={cn("text-[10px] font-bold", statusEntry.class)}>
                {statusEntry.label}
              </Badge>
            </div>
            <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <CardTitle className="text-base mt-2 group-hover:text-primary transition-colors leading-relaxed">{title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {createdAt}</span>
            {author && <span className="flex items-center gap-1"><User className="h-3 w-3" /> {author}</span>}
            {sectionsCount !== undefined && sectionsCount > 0 && (
              <span className="flex items-center gap-1"><FileText className="h-3 w-3" /> {sectionsCount} أقسام</span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
