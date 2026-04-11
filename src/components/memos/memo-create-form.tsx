"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { createMemoAction } from "@/app/(app)/investment-memos/_actions";
import { MEMO_TYPE_LABELS } from "@/types/reports";
import type { MemoType } from "@/types/database";

type Recommendation =
  | "strong_buy"
  | "buy"
  | "hold"
  | "sell"
  | "strong_sell";

type RiskLevel = "low" | "medium" | "high" | "very_high";

const RECOMMENDATION_LABELS: Record<Recommendation, string> = {
  strong_buy: "شراء قوي",
  buy: "شراء",
  hold: "احتفاظ",
  sell: "بيع",
  strong_sell: "بيع قوي",
};

const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  low: "منخفض",
  medium: "متوسط",
  high: "مرتفع",
  very_high: "مرتفع جداً",
};

const MEMO_TYPE_ENTRIES = (
  Object.entries(MEMO_TYPE_LABELS) as [MemoType, string][]
).map(([value, label]) => ({ value, label }));

const RECOMMENDATION_ENTRIES = (
  Object.entries(RECOMMENDATION_LABELS) as [Recommendation, string][]
).map(([value, label]) => ({ value, label }));

const RISK_LEVEL_ENTRIES = (
  Object.entries(RISK_LEVEL_LABELS) as [RiskLevel, string][]
).map(([value, label]) => ({ value, label }));

interface NeighborhoodOption {
  id: string;
  label: string;
}

interface PropertyTypeOption {
  id: string;
  label: string;
}

interface Props {
  neighborhoods?: NeighborhoodOption[];
  propertyTypes?: PropertyTypeOption[];
}

export function MemoCreateForm({
  neighborhoods = [],
  propertyTypes = [],
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const [type, setType] = React.useState<MemoType>("acquisition");
  const [recommendation, setRecommendation] =
    React.useState<Recommendation>("hold");
  const [riskLevel, setRiskLevel] = React.useState<RiskLevel>("medium");
  const [neighborhoodId, setNeighborhoodId] = React.useState<string>("");
  const [propertyTypeId, setPropertyTypeId] = React.useState<string>("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    // Base UI Select values aren't collected by FormData; patch them in.
    formData.set("type", type);
    formData.set("recommendation", recommendation);
    formData.set("risk_level", riskLevel);
    if (neighborhoodId) {
      formData.set("neighborhood_id", neighborhoodId);
    } else {
      formData.delete("neighborhood_id");
    }
    if (propertyTypeId) {
      formData.set("property_type_id", propertyTypeId);
    } else {
      formData.delete("property_type_id");
    }

    startTransition(async () => {
      try {
        const result = await createMemoAction(formData);
        if (result && !result.ok) {
          toast.error(result.error ?? "تعذّر إنشاء المذكرة");
        }
      } catch (err) {
        if (
          err &&
          typeof err === "object" &&
          "digest" in err &&
          typeof (err as { digest?: unknown }).digest === "string" &&
          (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
        ) {
          throw err;
        }
        console.error("[MemoCreateForm] submit failed:", err);
        toast.error("حدث خطأ غير متوقع");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="space-y-2">
        <label htmlFor="memo-title" className="text-sm font-medium">
          عنوان المذكرة
        </label>
        <Input
          id="memo-title"
          name="title"
          placeholder="مثال: فرصة استثمارية في حي النرجس"
          required
          autoFocus
          disabled={isPending}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="memo-type" className="text-sm font-medium">
            نوع المذكرة
          </label>
          <Select
            value={type}
            onValueChange={(v) => setType(v as MemoType)}
            disabled={isPending}
          >
            <SelectTrigger id="memo-type" className="w-full h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MEMO_TYPE_ENTRIES.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label htmlFor="memo-recommendation" className="text-sm font-medium">
            التوصية
          </label>
          <Select
            value={recommendation}
            onValueChange={(v) => setRecommendation(v as Recommendation)}
            disabled={isPending}
          >
            <SelectTrigger id="memo-recommendation" className="w-full h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RECOMMENDATION_ENTRIES.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label htmlFor="memo-risk" className="text-sm font-medium">
            مستوى المخاطر
          </label>
          <Select
            value={riskLevel}
            onValueChange={(v) => setRiskLevel(v as RiskLevel)}
            disabled={isPending}
          >
            <SelectTrigger id="memo-risk" className="w-full h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RISK_LEVEL_ENTRIES.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {neighborhoods.length > 0 && (
          <div className="space-y-2">
            <label
              htmlFor="memo-neighborhood"
              className="text-sm font-medium"
            >
              الحي <span className="text-muted-foreground">(اختياري)</span>
            </label>
            <Select
              value={neighborhoodId}
              onValueChange={(v) => setNeighborhoodId(v ?? "")}
              disabled={isPending}
            >
              <SelectTrigger id="memo-neighborhood" className="w-full h-11">
                <SelectValue placeholder="اختر حيًّا" />
              </SelectTrigger>
              <SelectContent>
                {neighborhoods.map((n) => (
                  <SelectItem key={n.id} value={n.id}>
                    {n.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {propertyTypes.length > 0 && (
          <div className="space-y-2">
            <label
              htmlFor="memo-property-type"
              className="text-sm font-medium"
            >
              نوع العقار{" "}
              <span className="text-muted-foreground">(اختياري)</span>
            </label>
            <Select
              value={propertyTypeId}
              onValueChange={(v) => setPropertyTypeId(v ?? "")}
              disabled={isPending}
            >
              <SelectTrigger id="memo-property-type" className="w-full h-11">
                <SelectValue placeholder="اختر نوع العقار" />
              </SelectTrigger>
              <SelectContent>
                {propertyTypes.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="memo-roi" className="text-sm font-medium">
            العائد المتوقع (%)
          </label>
          <Input
            id="memo-roi"
            name="expected_roi"
            type="number"
            inputMode="decimal"
            step="0.1"
            placeholder="مثال: 12.5"
            disabled={isPending}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="memo-amount" className="text-sm font-medium">
            مبلغ الاستثمار (ريال)
          </label>
          <Input
            id="memo-amount"
            name="investment_amount"
            type="number"
            inputMode="numeric"
            min={0}
            step="1000"
            placeholder="مثال: 500000"
            disabled={isPending}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="memo-content" className="text-sm font-medium">
          محتوى المذكرة
        </label>
        <Textarea
          id="memo-content"
          name="content"
          rows={8}
          placeholder="اكتب تحليل الفرصة الاستثمارية: الموقع، الأسعار، العائد المتوقع، المخاطر..."
          required
          disabled={isPending}
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/investment-memos")}
          disabled={isPending}
        >
          إلغاء
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isPending ? "جارٍ الإنشاء..." : "إنشاء المذكرة"}
        </Button>
      </div>
    </form>
  );
}
