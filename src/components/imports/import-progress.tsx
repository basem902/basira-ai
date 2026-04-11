"use client";

import { useTransition } from "react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CheckCircle,
  Loader2,
  AlertCircle,
  Clock,
  RotateCcw,
  XCircle,
  ArrowLeftRight,
} from "lucide-react";
import { toast } from "sonner";
import type { ImportStatusType } from "@/types/database";

// تسميات حالة الاستيراد بالعربية — مطابقة لقيم JSONB في قاعدة البيانات
const statusConfig: Record<
  ImportStatusType,
  { label: string; icon: typeof CheckCircle; color: string }
> = {
  pending: { label: "في الانتظار", icon: Clock, color: "text-muted-foreground" },
  validating: { label: "جاري التحقق...", icon: Loader2, color: "text-blue-500" },
  mapping: { label: "ربط الأعمدة", icon: ArrowLeftRight, color: "text-violet-500" },
  importing: { label: "جاري الاستيراد...", icon: Loader2, color: "text-primary" },
  completed: { label: "اكتمل بنجاح", icon: CheckCircle, color: "text-emerald-500" },
  failed: { label: "فشل الاستيراد", icon: AlertCircle, color: "text-rose-500" },
  rolled_back: { label: "تم التراجع", icon: RotateCcw, color: "text-zinc-500" },
};

interface ImportProgressProps {
  status: ImportStatusType;
  totalRows?: number;
  importedRows?: number;
  failedRows?: number;
  duplicateRows?: number;
  /** اخطاء التحقق المرتبطة بالاستيراد (اذا وُجدت) */
  validationErrors?: Array<{
    message_ar?: string;
    message_en?: string;
    message?: string;
  }> | null;
  /** اخر رسائل من import_logs بمستوى error */
  errorLogs?: Array<{ message: string }> | null;
  /**
   * Optional server actions for retry/rollback. When provided, the card will
   * render action buttons appropriate for the current status. Passed from the
   * parent (server) component so that the client can call them directly.
   */
  onRetryAction?: () => Promise<{ ok: true }>;
  onRollbackAction?: () => Promise<{ ok: true }>;
  className?: string;
}

export function ImportProgress({
  status,
  totalRows = 0,
  importedRows = 0,
  failedRows = 0,
  duplicateRows = 0,
  validationErrors,
  errorLogs,
  onRetryAction,
  onRollbackAction,
  className,
}: ImportProgressProps) {
  const [isPending, startTransition] = useTransition();
  const config = statusConfig[status] ?? statusConfig.pending;
  const Icon = config.icon;
  const percentage = totalRows > 0 ? Math.round((importedRows / totalRows) * 100) : 0;
  const isAnimating =
    status === "validating" || status === "mapping" || status === "importing";

  // استخراج اول رسالة خطأ (من validation_errors اولا، ثم من import_logs)
  const firstErrorMessage: string | null =
    status === "failed"
      ? validationErrors && validationErrors.length > 0
        ? validationErrors[0].message_ar ??
          validationErrors[0].message_en ??
          validationErrors[0].message ??
          null
        : errorLogs && errorLogs.length > 0
          ? errorLogs[0].message
          : null
      : null;

  const canRetry =
    onRetryAction && (status === "failed" || status === "rolled_back");
  const canRollback =
    onRollbackAction && (status === "completed" || status === "importing");

  const handleRetry = () => {
    if (!onRetryAction) return;
    startTransition(async () => {
      try {
        await onRetryAction();
        toast.success("تم بدء اعادة المحاولة");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "خطأ غير معروف";
        toast.error(`فشل: ${msg}`);
      }
    });
  };

  const handleRollback = () => {
    if (!onRollbackAction) return;
    startTransition(async () => {
      try {
        await onRollbackAction();
        toast.success("تم التراجع عن الاستيراد");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "خطأ غير معروف";
        toast.error(`فشل: ${msg}`);
      }
    });
  };

  return (
    <div className={cn("rounded-xl border bg-card p-6 shadow-sm", className)}>
      <div className="flex items-center gap-3 mb-4">
        <Icon className={cn("h-5 w-5", config.color, isAnimating && "animate-spin")} />
        <span className={cn("font-semibold", config.color)}>{config.label}</span>
        {status === "importing" && (
          <span className="text-sm text-muted-foreground mr-auto dir-ltr tabular-nums">
            {percentage}%
          </span>
        )}
        {(canRetry || canRollback) && (
          <div className="flex items-center gap-2 mr-auto">
            {canRollback && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={handleRollback}
                className="gap-2 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/30"
              >
                <XCircle className="h-4 w-4" />
                إيقاف والتراجع
              </Button>
            )}
            {canRetry && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={handleRetry}
                className="gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                إعادة المحاولة
              </Button>
            )}
          </div>
        )}
      </div>

      {(status === "failed" || status === "rolled_back") && (
        <div
          className="mb-4 rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-900/20 p-3 flex items-start gap-3"
          dir="rtl"
        >
          <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
              {status === "failed" ? "فشل الاستيراد" : "تم التراجع"}
            </p>
            <p className="text-xs text-rose-800 dark:text-rose-300 mt-1 break-words">
              {firstErrorMessage ?? "حدث خطأ غير معروف اثناء الاستيراد"}
            </p>
          </div>
        </div>
      )}

      {(status === "importing" || status === "completed") && (
        <>
          <Progress value={percentage} className="h-2 mb-4" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded-lg bg-muted/30 border">
              <p className="text-lg font-bold tabular-nums">
                {totalRows.toLocaleString("en-US")}
              </p>
              <p className="text-[11px] text-muted-foreground">إجمالي الصفوف</p>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/30">
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {importedRows.toLocaleString("en-US")}
              </p>
              <p className="text-[11px] text-muted-foreground">تم استيرادها</p>
            </div>
            <div className="p-3 rounded-lg bg-rose-50/50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/30">
              <p className="text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                {failedRows.toLocaleString("en-US")}
              </p>
              <p className="text-[11px] text-muted-foreground">فشلت</p>
            </div>
            <div className="p-3 rounded-lg bg-amber-50/50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30">
              <p className="text-lg font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {duplicateRows.toLocaleString("en-US")}
              </p>
              <p className="text-[11px] text-muted-foreground">مكررة</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
