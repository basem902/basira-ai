import { cn } from "@/lib/utils";
import { AlertCircle, AlertTriangle, Info } from "lucide-react";
import type { ImportLogEntry } from "@/types/imports";

/**
 * شكل مدخل العرض — يقبل اما الشكل الخام من `getImportLogs`
 * (ImportLogEntry من خدمة الاستيراد) او شكل عرض مبسط.
 *
 * هذا يسمح للمكون بان يكون استهلاكا مباشرا لنتيجة الخدمة بدون
 * تحويل اضافي على صفحة التفاصيل.
 */
interface RawLogEntry {
  id: string | number;
  level: "info" | "warn" | "error";
  message: string;
  /** snake_case من الخدمة */
  row_number?: number | null;
  /** camelCase للاستهلاك المحلي */
  rowNumber?: number | null;
  /** الطابع الزمني ISO من الخدمة */
  created_at?: string | null;
  /** او طابع زمني منسق مسبقا */
  timestamp?: string | null;
}

const levelConfig = {
  info: { icon: Info, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-900/10" },
  warn: {
    icon: AlertTriangle,
    color: "text-amber-500",
    bg: "bg-amber-50 dark:bg-amber-900/10",
  },
  error: {
    icon: AlertCircle,
    color: "text-rose-500",
    bg: "bg-rose-50 dark:bg-rose-900/10",
  },
};

const defaultLogs: RawLogEntry[] = [
  {
    id: 1,
    level: "info",
    message: "بدء عملية الاستيراد — 2,400 صف",
    timestamp: "14:32:01",
  },
  { id: 2, level: "info", message: "التحقق من صحة البيانات...", timestamp: "14:32:03" },
  {
    id: 3,
    level: "warn",
    message: "صف مكرر تم تخطيه (idempotency key موجود مسبقاً)",
    rowNumber: 45,
    timestamp: "14:32:15",
  },
  {
    id: 4,
    level: "error",
    message: "قيمة المساحة غير صالحة — يجب أن تكون رقماً موجباً",
    rowNumber: 128,
    timestamp: "14:32:22",
  },
];

interface ImportLogViewerProps {
  /** السجلات الحقيقية من `getImportLogs(importId)` او شكل عرض محلي */
  logs?: (ImportLogEntry | RawLogEntry)[];
  className?: string;
}

// تنسيق الطابع الزمني ISO الى وقت HH:MM:SS محلي — عند الغياب يرجع null
function formatTimestamp(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return value; // كانت بالفعل منسقة
    return d.toLocaleTimeString("ar-SA", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return value;
  }
}

export function ImportLogViewer({ logs, className }: ImportLogViewerProps) {
  const data: RawLogEntry[] = logs && logs.length > 0 ? (logs as RawLogEntry[]) : defaultLogs;

  return (
    <div className={cn("rounded-xl border bg-card shadow-sm overflow-hidden", className)}>
      <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between">
        <h4 className="font-semibold text-sm">سجل العمليات</h4>
        <span className="text-xs text-muted-foreground">{data.length} سجل</span>
      </div>
      <div className="max-h-[400px] overflow-auto">
        {data.map((log) => {
          const config = levelConfig[log.level] ?? levelConfig.info;
          const Icon = config.icon;
          const rowNum = log.rowNumber ?? log.row_number ?? null;
          const ts = log.timestamp ?? formatTimestamp(log.created_at ?? null);
          return (
            <div
              key={log.id}
              className={cn(
                "flex items-start gap-3 px-4 py-3 border-b last:border-0 text-sm",
                config.bg
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0 mt-0.5", config.color)} />
              <div className="flex-1 min-w-0">
                <p className="text-sm">{log.message}</p>
                <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground">
                  {rowNum != null && <span>صف #{rowNum}</span>}
                  {ts && <span className="dir-ltr">{ts}</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
