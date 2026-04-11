"use client";

import { cn } from "@/lib/utils";
import { ArrowLeftRight, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const sourceColumns = ["transaction_date", "property_type", "area_sqm", "price_total", "price_sqm", "neighborhood", "district", "city"];
const targetColumns = [
  { key: "transaction_date", label: "تاريخ الصفقة" },
  { key: "property_type", label: "نوع العقار" },
  { key: "area_sqm", label: "المساحة (م²)" },
  { key: "price_total", label: "السعر الإجمالي" },
  { key: "price_per_sqm", label: "سعر المتر" },
  { key: "neighborhood", label: "الحي" },
  { key: "district", label: "المنطقة" },
  { key: "city", label: "المدينة" },
];

const autoMappings: Record<string, string> = {
  transaction_date: "transaction_date",
  property_type: "property_type",
  area_sqm: "area_sqm",
  price_total: "price_total",
  price_sqm: "price_per_sqm",
  neighborhood: "neighborhood",
  district: "district",
  city: "city",
};

interface ColumnMapperProps {
  className?: string;
}

export function ColumnMapper({ className }: ColumnMapperProps) {
  return (
    <div className={cn("rounded-xl border bg-card p-6 shadow-sm", className)}>
      <h3 className="font-semibold text-lg mb-2">ربط الأعمدة</h3>
      <p className="text-sm text-muted-foreground mb-6">
        تم اقتراح ربط تلقائي للأعمدة. يمكنك تعديل الربط يدوياً.
      </p>
      <div className="space-y-3">
        {sourceColumns.map((col) => {
          const mapped = autoMappings[col];
          const target = targetColumns.find((t) => t.key === mapped);
          return (
            <div key={col} className="flex items-center gap-3 p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors">
              <div className="flex-1 min-w-0">
                <code className="text-xs bg-muted px-2 py-1 rounded font-mono">{col}</code>
              </div>
              <ArrowLeftRight className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0 flex items-center gap-2">
                <select className="flex h-8 w-full items-center rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring" defaultValue={mapped}>
                  <option value="">— تخطي —</option>
                  {targetColumns.map((t) => (
                    <option key={t.key} value={t.key}>{t.label}</option>
                  ))}
                </select>
                {target && <Check className="h-4 w-4 text-emerald-500 shrink-0" />}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2 mt-4 text-xs text-muted-foreground">
        <AlertCircle className="h-3 w-3" />
        <span>الأعمدة غير المربوطة سيتم تجاهلها أثناء الاستيراد.</span>
      </div>
    </div>
  );
}
