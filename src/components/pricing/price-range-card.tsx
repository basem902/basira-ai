import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Calculator } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";

interface PriceRange {
  min_price_per_sqm: number;
  max_price_per_sqm: number;
  avg_price_per_sqm: number;
  median_price_per_sqm: number;
  percentile_25: number;
  percentile_75: number;
  sample_size: number;
}

interface PriceRangeCardProps {
  range: PriceRange | null;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export function PriceRangeCard({ range }: PriceRangeCardProps) {
  if (!range || range.sample_size === 0) {
    return (
      <Card className="shadow-sm border-emerald-100 dark:border-emerald-900/50 relative overflow-hidden h-full">
        <div className="absolute top-0 right-0 w-2 h-full bg-emerald-500"></div>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base md:text-lg">
            <Calculator className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            النطاق السعري المقترح
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={Calculator}
            title="لا توجد بيانات تسعير"
            description="لم يتم العثور على صفقات كافية لحساب النطاق السعري في هذا الحي."
          />
        </CardContent>
      </Card>
    );
  }

  const { min_price_per_sqm, max_price_per_sqm, avg_price_per_sqm, percentile_25, percentile_75, sample_size } = range;

  // Confidence scales with sample size (0-100), capped at 95%.
  const confidence = Math.min(95, Math.round((sample_size / 100) * 95));

  // Position of the marker relative to the [min, max] range.
  const spread = Math.max(1, max_price_per_sqm - min_price_per_sqm);
  const markerPct = Math.min(
    100,
    Math.max(0, ((avg_price_per_sqm - min_price_per_sqm) / spread) * 100)
  );
  const p25Pct = Math.min(
    100,
    Math.max(0, ((percentile_25 - min_price_per_sqm) / spread) * 100)
  );
  const p75Pct = Math.min(
    100,
    Math.max(0, ((percentile_75 - min_price_per_sqm) / spread) * 100)
  );

  return (
    <Card className="shadow-sm border-emerald-100 dark:border-emerald-900/50 relative overflow-hidden h-full">
      <div className="absolute top-0 right-0 w-2 h-full bg-emerald-500"></div>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base md:text-lg">
            <Calculator className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            النطاق السعري المقترح
          </CardTitle>
          <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-400 border-none font-normal">
            دقة: {confidence}%
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-8 flex flex-col justify-center mt-2">
        <div className="flex flex-col items-center justify-center">
          <span className="text-sm font-medium text-muted-foreground mb-2">تقدير الذكاء الاصطناعي للمتر المربع</span>
          <div className="flex items-end gap-2">
            <span className="text-5xl font-bold dir-ltr tracking-tighter text-emerald-600 dark:text-emerald-400">
              {formatNumber(avg_price_per_sqm)}
            </span>
            <span className="text-xl font-medium text-muted-foreground pb-1">س.ر</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center text-sm px-1">
            <span className="text-muted-foreground">الأدنى</span>
            <span className="font-semibold dir-ltr">{formatNumber(min_price_per_sqm)}</span>
          </div>

          <div className="relative w-full h-3 bg-muted rounded-full overflow-hidden">
            <div className="absolute top-0 left-0 h-full bg-emerald-100 dark:bg-emerald-900/40 w-full border-x"></div>
            <div
              className="absolute top-0 h-full bg-emerald-500 rounded-full"
              style={{ left: `${p25Pct}%`, right: `${100 - p75Pct}%` }}
            />
            <div
              className="absolute top-1/2 h-5 w-1.5 bg-foreground -translate-y-1/2 rounded-full shadow-md z-10"
              style={{ left: `${markerPct}%` }}
            />
          </div>

          <div className="flex justify-between items-center text-sm px-1">
            <span className="text-muted-foreground">الأعلى</span>
            <span className="font-semibold dir-ltr">{formatNumber(max_price_per_sqm)}</span>
          </div>
        </div>

        <div className="pt-6 border-t flex items-center justify-between mt-auto">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TrendingUp className="h-4 w-4 text-emerald-500" />
            <span>حجم العينة</span>
          </div>
          <span className="font-bold text-emerald-600 dark:text-emerald-400 dir-ltr">{sample_size}</span>
        </div>
      </CardContent>
    </Card>
  );
}
