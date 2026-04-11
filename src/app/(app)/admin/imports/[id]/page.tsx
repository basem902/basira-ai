export const dynamic = "force-dynamic";

import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileUp,
  AlertCircle,
  Loader2,
  XCircle,
  ArrowLeftRight,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ImportProgress } from "@/components/imports/import-progress";
import { ImportLogViewer } from "@/components/imports/import-log-viewer";
import {
  getImportLogs,
  getImportStatus,
} from "@/services/imports.service";
import { createClient } from "@/lib/supabase/server";
import { getUser, getOrgContext } from "@/services/auth.service";
import { fromJsonb } from "@/types/database";
import type {
  ColumnMapping,
  ImportLogEntry,
  ImportProgress as ImportProgressType,
} from "@/types/imports";
import { IMPORT_STATUS_LABELS, TARGET_FIELD_LABELS } from "@/types/imports";
import type { DatasetImport, ImportStatusType } from "@/types/database";
import { retryImportAction, rollbackImportAction } from "../_actions";

// ============================================================================
// Helpers
// ============================================================================

function formatFileSize(bytes: number | null | undefined): string {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} كيلوبايت`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} ميجابايت`;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("ar-SA");
  } catch {
    return "—";
  }
}

const STATUS_BADGE_CLASSES: Record<ImportStatusType, string> = {
  pending:
    "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
  validating:
    "bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-400 border-sky-200 dark:border-sky-800",
  mapping:
    "bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-400 border-violet-200 dark:border-violet-800",
  importing: "bg-primary/10 text-primary border-primary/30",
  completed:
    "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
  failed:
    "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800",
  rolled_back:
    "bg-zinc-100 dark:bg-zinc-900/40 text-zinc-700 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800",
};

const STATUS_ICONS: Record<ImportStatusType, typeof CheckCircle2> = {
  pending: Clock,
  validating: Loader2,
  mapping: ArrowLeftRight,
  importing: Loader2,
  completed: CheckCircle2,
  failed: XCircle,
  rolled_back: RotateCcw,
};

// ============================================================================
// Server-side loaders
// ============================================================================

/**
 * Fetch the raw dataset_imports row (we need the full record for file_name,
 * file_size, column_mappings JSONB, etc. — getImportStatus only returns the
 * ImportProgress projection).
 */
async function loadImportRecord(
  importId: string,
  orgId: string
): Promise<DatasetImport | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dataset_imports")
    .select("*")
    .eq("id", importId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (error) {
    console.error("[admin/imports/[id]] failed to load record:", error);
    return null;
  }
  return (data as DatasetImport | null) ?? null;
}

// ============================================================================
// Page
// ============================================================================

export default async function ImportDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // ---- auth ----
  const user = await getUser();
  if (!user) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        يجب تسجيل الدخول
      </div>
    );
  }
  const orgContext = await getOrgContext(user.id);
  if (!orgContext) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        لا يوجد سياق منظمة نشط
      </div>
    );
  }
  const orgId = orgContext.organization_id;

  // ---- load in parallel ----
  const [recordResult, progressResult, logsResult] = await Promise.allSettled([
    loadImportRecord(id, orgId),
    getImportStatus(id),
    getImportLogs(id),
  ]);

  const record: DatasetImport | null =
    recordResult.status === "fulfilled" ? recordResult.value : null;

  // If the record doesn't exist (or doesn't belong to this org) -> 404
  if (!record) {
    notFound();
  }

  const progress: ImportProgressType | null =
    progressResult.status === "fulfilled" ? progressResult.value : null;
  const logs: ImportLogEntry[] =
    logsResult.status === "fulfilled" ? logsResult.value : [];

  const progressError =
    progressResult.status === "rejected" ? progressResult.reason : null;
  const logsError = logsResult.status === "rejected" ? logsResult.reason : null;

  if (progressError) {
    console.error("[admin/imports/[id]] getImportStatus failed:", progressError);
  }
  if (logsError) {
    console.error("[admin/imports/[id]] getImportLogs failed:", logsError);
  }

  // ---- derived ----
  const status: ImportStatusType = record.status;
  const StatusIcon = STATUS_ICONS[status];
  const statusSpinning =
    status === "validating" || status === "mapping" || status === "importing";
  const totalRows = record.row_count ?? 0;
  const importedRows = record.imported_rows ?? 0;
  const failedRows = record.failed_rows ?? 0;
  const duplicateRows = record.duplicate_rows ?? 0;

  // Narrow the JSONB column_mappings back to our domain shape
  const mapping = fromJsonb<ColumnMapping | null>(record.column_mappings);
  const mappedEntries =
    mapping?.entries.filter((e) => e.target_field !== "ignore") ?? [];

  // validation errors (first few) as a card
  const validationErrors =
    (record.validation_errors as Array<{
      message_ar?: string;
      message_en?: string;
      message?: string;
    }> | null) ?? null;

  const errorLogs = logs.filter((l) => l.level === "error").slice(0, 5);

  // Bind server actions for this specific import id
  const boundRetry = retryImportAction.bind(null, id);
  const boundRollback = rollbackImportAction.bind(null, id);

  return (
    <div className="flex flex-col gap-6 pb-10">
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <Link
          href="/admin/imports"
          className="hover:text-primary transition-colors flex items-center gap-1"
        >
          <ArrowRight className="h-4 w-4" /> العودة للقائمة
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium truncate max-w-[360px]">
          {record.file_name}
        </span>
      </div>

      <PageHeader
        title="تتبع عملية الاستيراد"
        description={`الملف: ${record.file_name}`}
      >
        <Badge
          variant="outline"
          className={`${STATUS_BADGE_CLASSES[status]} gap-1 rounded-md px-3 py-1`}
        >
          <StatusIcon
            className={`h-3 w-3 ${statusSpinning ? "animate-spin" : ""}`}
          />
          {IMPORT_STATUS_LABELS[status]}
        </Badge>
      </PageHeader>

      {(progressError || logsError) && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          تعذر تحميل بعض بيانات هذه العملية — قد تكون القيم الظاهرة غير مكتملة.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 space-y-6">
          {/* ========== File meta card ========== */}
          <div className="rounded-xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <FileUp className="h-5 w-5 text-primary" />
                معلومات الملف
              </h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-5 bg-muted/40 rounded-xl border border-muted">
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs font-semibold">
                  حجم الملف
                </span>
                <span className="font-medium text-sm tabular-nums">
                  {formatFileSize(record.file_size)}
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs font-semibold">
                  عدد الصفوف
                </span>
                <span className="font-medium text-sm tabular-nums">
                  {totalRows.toLocaleString("en-US")}
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs font-semibold">
                  تاريخ الرفع
                </span>
                <span className="font-medium text-sm">
                  {formatDate(record.created_at)}
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs font-semibold">
                  وقت البدء
                </span>
                <span className="font-medium text-sm">
                  {formatDate(record.started_at)}
                </span>
              </div>
            </div>
          </div>

          {/* ========== Progress + actions card ========== */}
          <ImportProgress
            status={status}
            totalRows={totalRows}
            importedRows={importedRows}
            failedRows={failedRows}
            duplicateRows={duplicateRows}
            validationErrors={validationErrors}
            errorLogs={errorLogs.map((l) => ({ message: l.message }))}
            onRetryAction={boundRetry}
            onRollbackAction={boundRollback}
          />

          {/* ========== Logs ========== */}
          <ImportLogViewer logs={logs} />
        </div>

        <div className="space-y-6">
          {/* ========== Column mapping display ========== */}
          <div className="rounded-xl border bg-card shadow-sm p-6">
            <h3 className="font-semibold text-lg mb-6 flex items-center justify-between">
              مخطط الأعمدة المعتمد
              <Badge className="font-normal" variant="secondary">
                {mappedEntries.length} عمود
              </Badge>
            </h3>
            {mappedEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                لم يتم حفظ ربط الأعمدة بعد
              </p>
            ) : (
              <div className="space-y-4">
                {mappedEntries.map((entry) => (
                  <div
                    key={entry.source_column}
                    className="flex justify-between items-center text-sm pb-3 border-b border-muted last:border-0"
                  >
                    <span
                      className={`font-medium dir-ltr ${
                        entry.required
                          ? "text-emerald-600 dark:text-emerald-400 font-bold"
                          : "text-muted-foreground"
                      }`}
                    >
                      {entry.source_column}
                    </span>
                    <span className="font-bold flex items-center gap-1.5">
                      {entry.required && (
                        <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                      )}
                      {TARGET_FIELD_LABELS[entry.target_field]}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ========== Progress summary card ========== */}
          {progress && (
            <div className="rounded-xl border bg-card p-6 shadow-sm">
              <h3 className="font-semibold text-lg mb-4">ملخص التقدم</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">نسبة الاكتمال</span>
                  <span className="font-semibold tabular-nums">
                    {progress.progress_pct}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">الدفعة الحالية</span>
                  <span className="font-semibold tabular-nums">
                    {progress.current_batch} / {progress.total_batches}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">الوقت المنقضي</span>
                  <span className="font-semibold tabular-nums">
                    {progress.elapsed_seconds}s
                  </span>
                </div>
                {progress.estimated_remaining_seconds != null && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">الوقت المتبقي</span>
                    <span className="font-semibold tabular-nums">
                      {progress.estimated_remaining_seconds}s
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

