import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Calendar, TrendingUp, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface MemoCardProps {
  id: string;
  title: string;
  neighborhood: string;
  city?: string;
  recommendation: "buy" | "hold" | "sell" | "watch";
  score: number;
  createdAt: string;
  className?: string;
}

const recConfig: Record<string, { label: string; class: string }> = {
  buy: { label: "شراء", class: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  hold: { label: "احتفاظ", class: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  sell: { label: "بيع", class: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400" },
  watch: { label: "مراقبة", class: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
};

export function MemoCard({ id, title, neighborhood, city = "جدة", recommendation, score, createdAt, className }: MemoCardProps) {
  const rec = recConfig[recommendation];
  return (
    <Link href={`/investment-memos/${id}`}>
      <Card className={cn("hover:shadow-lg transition-all duration-200 group cursor-pointer", className)}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <Badge variant="outline" className={cn("text-[10px] font-bold", rec.class)}>{rec.label}</Badge>
            <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <CardTitle className="text-base mt-2 group-hover:text-primary transition-colors leading-relaxed">{title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
            <MapPin className="h-3 w-3" />
            <span>{neighborhood}، {city}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" /> {createdAt}
            </span>
            <span className="flex items-center gap-1 text-sm font-bold">
              <TrendingUp className="h-3 w-3 text-primary" />
              {score}/100
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
