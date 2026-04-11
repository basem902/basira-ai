"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  MapPin,
  Calculator,
  Ruler,
  Building2,
  Layers,
  Loader2,
} from "lucide-react";
import { LandResult } from "@/components/land/land-result";
import type { LandAssessmentOutput } from "@/types/reports";

export type LandFormAction = (
  input: FormData
) => Promise<
  | { ok: true; result: LandAssessmentOutput }
  | { ok: false; error: string }
>;

interface LandFormProps {
  action: LandFormAction;
}

export function LandForm({ action }: LandFormProps) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<LandAssessmentOutput | null>(null);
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
        setError("حدث خطأ أثناء حساب التقييم");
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
          <MapPin className="h-5 w-5 text-primary" />
          محددات الأرض المعنية بالتقييم
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" /> عنوان
              التقييم
            </label>
            <Input
              name="title"
              placeholder="تقييم أرض شمال جدة"
              required
              className="text-right"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" /> معرف الحي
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
              <Ruler className="h-3.5 w-3.5 text-muted-foreground" /> المساحة
              (م²)
            </label>
            <Input
              name="area_sqm"
              className="dir-ltr text-right"
              placeholder="500"
              type="number"
              min="1"
              step="1"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Ruler className="h-3.5 w-3.5 text-muted-foreground" /> السعر
              المطلوب (ر.س)
            </label>
            <Input
              name="asking_price"
              className="dir-ltr text-right"
              placeholder="2500000"
              type="number"
              min="0"
              step="1"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-muted-foreground" /> نسبة
              البناء (%)
            </label>
            <Input
              name="building_ratio"
              className="dir-ltr text-right"
              placeholder="60"
              type="number"
              min="0"
              max="100"
              step="1"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-muted-foreground" /> عدد
              الأدوار
            </label>
            <Input
              name="max_floors"
              className="dir-ltr text-right"
              placeholder="4"
              type="number"
              min="1"
              step="1"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground" /> تكلفة
              البناء للمتر
            </label>
            <Input
              name="construction_cost_per_sqm"
              className="dir-ltr text-right"
              placeholder="1800"
              type="number"
              min="0"
              step="1"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground" /> نوع
              الاستخدام المقترح
            </label>
            <select
              name="proposed_use"
              className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            >
              <option value="residential">سكني (فلل / شقق)</option>
              <option value="commercial">تجاري (مكاتب / محلات)</option>
              <option value="mixed">مختلط (سكني + تجاري)</option>
              <option value="hospitality">فندقي / ضيافة</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <Button
          type="submit"
          disabled={isPending}
          className="w-full gap-2 mt-6 font-bold tracking-wide"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Calculator className="h-4 w-4" />
          )}
          {isPending ? "جاري التحليل..." : "تحليل الجدوى الآلي للموقع"}
        </Button>
      </form>

      {result && <LandResult result={result} />}
    </div>
  );
}
