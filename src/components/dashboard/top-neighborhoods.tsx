import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import type { NeighborhoodWithScores } from '@/types/database';

interface TopNeighborhoodsProps {
  neighborhoods: NeighborhoodWithScores[];
}

export function TopNeighborhoods({ neighborhoods }: TopNeighborhoodsProps) {
  if (!neighborhoods || neighborhoods.length === 0) {
    return (
      <div className="flex h-full min-h-[120px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
        لا توجد بيانات أحياء متاحة حالياً
      </div>
    );
  }

  // ترتيب تنازلي حسب الدرجة الكلية
  const sorted = [...neighborhoods].sort(
    (a, b) => (b.area_score?.overall_score ?? 0) - (a.area_score?.overall_score ?? 0)
  );

  return (
    <div className="space-y-4 w-full">
      {sorted.map((n) => {
        const overall = n.area_score?.overall_score ?? null;
        const momentum = n.area_score?.momentum_score ?? null;
        // معدل الزخم كمؤشر للاتجاه (tbd: change since last period)
        let trend: 'up' | 'down' | 'neutral' = 'neutral';
        if (momentum !== null) {
          if (momentum >= 60) trend = 'up';
          else if (momentum <= 40) trend = 'down';
        }
        const scoreOutOfTen = overall !== null ? (overall / 10).toFixed(1) : '—';
        const changeLabel =
          momentum !== null
            ? `${momentum >= 50 ? '+' : ''}${(momentum - 50).toFixed(1)}`
            : '0.0';

        return (
          <div
            key={n.id}
            className="flex items-center justify-between p-3 rounded-lg border bg-background hover:bg-muted/50 transition-colors"
          >
            <div className="flex flex-col">
              <span className="font-semibold text-sm">{n.name_ar || n.name}</span>
              <span className="text-xs text-muted-foreground mt-0.5">درجة الحي</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end">
                <span className="font-bold text-sm">
                  {scoreOutOfTen}{' '}
                  <span className="text-muted-foreground text-xs font-normal">/ 10</span>
                </span>
                <span
                  className={`text-xs mt-0.5 flex items-center gap-1 ${
                    trend === 'up'
                      ? 'text-emerald-500'
                      : trend === 'down'
                      ? 'text-rose-500'
                      : 'text-muted-foreground'
                  }`}
                >
                  <span className="dir-ltr">{changeLabel}</span>
                  {trend === 'up' && <ArrowUpRight className="h-3 w-3" />}
                  {trend === 'down' && <ArrowDownRight className="h-3 w-3" />}
                  {trend === 'neutral' && <Minus className="h-3 w-3" />}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
