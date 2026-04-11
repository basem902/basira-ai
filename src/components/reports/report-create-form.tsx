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

import { createReportAction } from "@/app/(app)/reports/_actions";
import { REPORT_TYPE_LABELS } from "@/types/reports";
import type { ReportType } from "@/types/database";

interface NeighborhoodOption {
  id: string;
  label: string;
}

interface Props {
  neighborhoods?: NeighborhoodOption[];
}

const REPORT_TYPE_ENTRIES: { value: ReportType; label: string }[] = (
  Object.entries(REPORT_TYPE_LABELS) as [ReportType, string][]
).map(([value, label]) => ({ value, label }));

/**
 * نموذج إنشاء تقرير جديد — يستدعي createReportAction
 * وينتظر إعادة توجيه الخادم الى /reports/<new-id>.
 */
export function ReportCreateForm({ neighborhoods = [] }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [reportType, setReportType] =
    React.useState<ReportType>("neighborhood_analysis");
  const [neighborhoodId, setNeighborhoodId] = React.useState<string>("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    // Server-side controlled-input sync — FormData collection misses
    // Base UI Select values, so we inject them explicitly.
    formData.set("type", reportType);
    if (neighborhoodId) {
      formData.set("neighborhood_id", neighborhoodId);
    } else {
      formData.delete("neighborhood_id");
    }

    startTransition(async () => {
      try {
        const result = await createReportAction(formData);
        // `createReportAction` either throws NEXT_REDIRECT or returns an error.
        if (result && !result.ok) {
          toast.error(result.error ?? "تعذّر إنشاء التقرير");
        }
      } catch (err) {
        // next/navigation redirect() throws — rethrow so Next can handle it
        if (
          err &&
          typeof err === "object" &&
          "digest" in err &&
          typeof (err as { digest?: unknown }).digest === "string" &&
          (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
        ) {
          throw err;
        }
        console.error("[ReportCreateForm] submit failed:", err);
        toast.error("حدث خطأ غير متوقع");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="space-y-2">
        <label htmlFor="report-title" className="text-sm font-medium">
          عنوان التقرير
        </label>
        <Input
          id="report-title"
          name="title"
          placeholder="مثال: تحليل سوق حي الياسمين"
          required
          autoFocus
          disabled={isPending}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="report-type" className="text-sm font-medium">
          نوع التقرير
        </label>
        <Select
          value={reportType}
          onValueChange={(v) => setReportType(v as ReportType)}
          disabled={isPending}
        >
          <SelectTrigger id="report-type" className="w-full h-11">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REPORT_TYPE_ENTRIES.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {neighborhoods.length > 0 && (
        <div className="space-y-2">
          <label htmlFor="report-neighborhood" className="text-sm font-medium">
            الحي <span className="text-muted-foreground">(اختياري)</span>
          </label>
          <Select
            value={neighborhoodId}
            onValueChange={(v) => setNeighborhoodId(v ?? "")}
            disabled={isPending}
          >
            <SelectTrigger id="report-neighborhood" className="w-full h-11">
              <SelectValue placeholder="اختر حيًّا أو اتركه فارغًا" />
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

      <div className="space-y-2">
        <label htmlFor="report-description" className="text-sm font-medium">
          الوصف <span className="text-muted-foreground">(اختياري)</span>
        </label>
        <Textarea
          id="report-description"
          name="description"
          rows={4}
          placeholder="وصف مختصر للتقرير وأهدافه"
          disabled={isPending}
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/reports")}
          disabled={isPending}
        >
          إلغاء
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isPending ? "جارٍ الإنشاء..." : "إنشاء التقرير"}
        </Button>
      </div>
    </form>
  );
}
