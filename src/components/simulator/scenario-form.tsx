"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Database,
  PlayCircle,
  Sliders,
  TrendingUp,
  Percent,
  Building2,
  Loader2,
} from "lucide-react";
import { ScenarioResult } from "@/components/simulator/scenario-result";
import type { SimulationResult } from "@/types/reports";

export type ScenarioFormAction = (
  input: FormData
) => Promise<
  | { ok: true; result: SimulationResult }
  | { ok: false; error: string }
>;

interface ScenarioFormProps {
  action: ScenarioFormAction;
}

export function ScenarioForm({ action }: ScenarioFormProps) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      try {
        const res = await action(formData);
        if (res.ok) {
          setResult(res.result);
        } else {
          setError(res.error);
        }
      } catch {
        setError("حدث خطأ أثناء تشغيل المحاكاة");
      }
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <form
        action={handleSubmit}
        className="rounded-xl border bg-card p-6 shadow-sm"
      >
        <h3 className="font-semibold text-lg flex items-center gap-2 mb-6">
          <Database className="h-5 w-5 text-primary" />
          المتغيرات الاقتصادية والسوقية
        </h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-muted-foreground" /> عنوان
              السيناريو
            </label>
            <Input
              name="title"
              placeholder="مثال: ارتفاع الفائدة 2026"
              required
              className="text-right"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-muted-foreground" /> معرف
              الحي
            </label>
            <Input
              name="neighborhood_id"
              placeholder="UUID للحي"
              required
              className="dir-ltr text-right"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Percent className="h-3.5 w-3.5 text-muted-foreground" /> نسبة
              التغير في السعر (%)
            </label>
            <Input
              name="price_change_pct"
              className="dir-ltr text-right"
              placeholder="5"
              type="number"
              step="0.1"
              defaultValue="0"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" /> نسبة
              التغير في الطلب (%)
            </label>
            <Input
              name="demand_change_pct"
              className="dir-ltr text-right"
              placeholder="10"
              type="number"
              step="0.1"
              defaultValue="0"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground" /> نسبة
              التغير في العرض (%)
            </label>
            <Input
              name="supply_change_pct"
              className="dir-ltr text-right"
              placeholder="0"
              type="number"
              step="0.1"
              defaultValue="0"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-muted-foreground" /> نطاق
              المحاكاة الزمني
            </label>
            <select
              name="period_months"
              defaultValue="12"
              className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            >
              <option value="6">6 أشهر</option>
              <option value="12">سنة واحدة</option>
              <option value="24">سنتان</option>
              <option value="60">5 سنوات</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Percent className="h-3.5 w-3.5 text-muted-foreground" /> سعر
              الفائدة (اختياري)
            </label>
            <Input
              name="interest_rate"
              className="dir-ltr text-right"
              placeholder="5.5"
              type="number"
              step="0.1"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={isPending}
            className="w-full gap-2 mt-2 font-bold"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PlayCircle className="h-4 w-4" />
            )}
            {isPending ? "جاري تشغيل المحاكاة..." : "تشغيل محاكاة السيناريو"}
          </Button>
        </div>
      </form>

      {result && <ScenarioResult result={result} />}
    </div>
  );
}
