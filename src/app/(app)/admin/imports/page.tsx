export const dynamic = "force-dynamic";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Plus,
  FileUp,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  Loader2,
  AlertCircle,
  ArrowLeftRight,
  Inbox,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ImportWizard } from "@/components/imports/import-wizard";
import { EmptyState } from "@/components/shared/empty-state";
import Link from "next/link";
import { listImports } from "@/services/imports.service";
import { getUser, getOrgContext } from "@/services/auth.service";
import { IMPORT_STATUS_LABELS } from "@/types/imports";
import type { ImportStatusType, DatasetImport } from "@/types/database";

// خريطة التصميم المرئي لكل حالة استيراد — تحافظ على اللون والأيقونة
// والتسمية العربية الموحدة من types/imports.ts
const STATUS_STYLES: Record<
  ImportStatusType,
  { icon: typeof CheckCircle2; className: string }
> = {
  pending: {
    icon: Clock,
    className:
      "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
  },
  validating: {
    icon: Loader2,
    className:
      "bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-400 border-sky-200 dark:border-sky-800",
  },
  mapping: {
    icon: ArrowLeftRight,
    className:
      "bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-400 border-violet-200 dark:border-violet-800",
  },
  importing: {
    icon: Loader2,
    className:
      "bg-primary/10 text-primary border-primary/30",
  },
  completed: {
    icon: CheckCircle2,
    className:
      "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
  },
  failed: {
    icon: XCircle,
    className:
      "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800",
  },
  rolled_back: {
    icon: RotateCcw,
    className:
      "bg-zinc-100 dark:bg-zinc-900/40 text-zinc-700 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800",
  },
};

function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  try {
    return new Date(value).toLocaleDateString("ar-SA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

export default async function ImportsPage() {
  let imports: DatasetImport[] = [];
  let loadError = false;

  try {
    const user = await getUser();
    if (!user) {
      throw new Error("Unauthenticated");
    }
    const orgContext = await getOrgContext(user.id);
    if (!orgContext) {
      throw new Error("No organization context");
    }
    imports = await listImports(orgContext.organization_id);
  } catch (err) {
    console.error("[admin/imports/page] failed to load imports:", err);
    loadError = true;
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="إدارة الاستيراد"
        description="استيراد ومعالجة مجموعات البيانات العقارية الخام لتغذية محرك الذكاء الاصطناعي."
      >
        <ImportWizard>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            استيراد جديد
          </Button>
        </ImportWizard>
      </PageHeader>

      {loadError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          حدث خطأ أثناء تحميل قائمة عمليات الاستيراد
        </div>
      )}

      {!loadError && imports.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="لا توجد عمليات استيراد بعد"
          description="ابدأ بإنشاء عملية استيراد جديدة لتغذية محرك الذكاء الاصطناعي ببيانات السوق العقارية."
        />
      ) : (
        !loadError && (
          <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>الملف</TableHead>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>تقدم المعالجة</TableHead>
                  <TableHead>عدد الصفوف</TableHead>
                  <TableHead className="text-left w-[100px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {imports.map((row) => {
                  const style = STATUS_STYLES[row.status] ?? STATUS_STYLES.pending;
                  const Icon = style.icon;
                  const totalRows = row.row_count ?? 0;
                  const processed =
                    row.imported_rows + row.failed_rows + row.duplicate_rows;
                  const isSpinning =
                    row.status === "validating" ||
                    row.status === "importing" ||
                    row.status === "mapping";
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <FileUp className="h-4 w-4 text-primary shrink-0" />
                          <span className="truncate max-w-[280px]" title={row.file_name}>
                            {row.file_name}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(row.created_at)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`${style.className} gap-1 rounded-md`}
                        >
                          <Icon
                            className={`h-3 w-3 ${isSpinning ? "animate-spin" : ""}`}
                          />
                          {IMPORT_STATUS_LABELS[row.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm tabular-nums">
                        {processed.toLocaleString("en-US")} /{" "}
                        {totalRows.toLocaleString("en-US")}
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums text-sm">
                        {totalRows.toLocaleString("en-US")}
                      </TableCell>
                      <TableCell className="text-left">
                        <Link
                          href={`/admin/imports/${row.id}`}
                          className="text-sm text-primary hover:underline font-medium"
                        >
                          التفاصيل
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )
      )}
    </div>
  );
}
