"use client";

import * as React from "react";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Eye,
  Settings2,
  Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  uploadAndValidateAction,
  saveMappingAction,
  startImportAction,
} from "@/app/(app)/admin/imports/_actions";
import type { ColumnMapping, TargetField } from "@/types/imports";
import { TARGET_FIELD_LABELS } from "@/types/imports";

// الخطوات الخمس بالترتيب النهائي:
// 1) رفع الملف → 2) معاينة → 3) ربط الاعمدة → 4) الاعدادات → 5) تاكيد
const STEP_LABELS = [
  "رفع الملف",
  "معاينة البيانات",
  "ربط الاعمدة",
  "الاعدادات",
  "تاكيد",
] as const;
const TOTAL_STEPS = 5;

type OverwriteMode = "skip" | "overwrite" | "append";

interface WizardPersistedState {
  step: number;
  importId: string | null;
  previewRows: Record<string, string>[];
  detectedColumns: string[];
  rowCount: number;
  // mapping: source_column -> target_field
  mappingByColumn: Record<string, TargetField>;
  dedupKey: string[];
  overwriteMode: OverwriteMode;
}

const DEFAULT_STATE: WizardPersistedState = {
  step: 1,
  importId: null,
  previewRows: [],
  detectedColumns: [],
  rowCount: 0,
  mappingByColumn: {},
  dedupKey: ["transaction_date", "price", "area_sqm", "neighborhood_name"],
  overwriteMode: "skip",
};

const DEDUP_COLUMN_OPTIONS: { key: string; label: string }[] = [
  { key: "transaction_date", label: "تاريخ الصفقة" },
  { key: "price", label: "السعر" },
  { key: "area_sqm", label: "المساحة" },
  { key: "neighborhood_name", label: "اسم الحي" },
  { key: "district_name", label: "اسم المنطقة" },
  { key: "property_type", label: "نوع العقار" },
];

/** القائمة الكاملة للحقول المستهدفة (مع `ignore`) */
const TARGET_FIELD_OPTIONS: { key: TargetField; label: string }[] = (
  Object.keys(TARGET_FIELD_LABELS) as TargetField[]
).map((k) => ({ key: k, label: TARGET_FIELD_LABELS[k] }));

/** الحقول المطلوبة من خدمة الاستيراد */
const REQUIRED_TARGET_FIELDS: TargetField[] = [
  "transaction_date",
  "price",
  "area_sqm",
];

export function ImportWizard({
  children,
  importId: importIdProp,
}: {
  children: React.ReactNode;
  importId?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const storageKey = `import-wizard-${importIdProp ?? "new"}`;

  const [state, setState] = useState<WizardPersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // اعادة تحميل الحالة من sessionStorage عند التركيب
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WizardPersistedState>;
        setState({ ...DEFAULT_STATE, ...parsed });
      }
    } catch {
      // تجاهل الاخطاء في التحليل
    }
    setHydrated(true);
  }, [storageKey]);

  // حفظ الحالة في sessionStorage عند كل تغيير (بعد الترطيب فقط)
  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // تجاهل فشل الحفظ
    }
  }, [state, storageKey, hydrated]);

  const step = state.step;
  const setStep = (s: number) => setState((prev) => ({ ...prev, step: s }));

  const toggleDedupColumn = (col: string) => {
    setState((prev) => ({
      ...prev,
      dedupKey: prev.dedupKey.includes(col)
        ? prev.dedupKey.filter((c) => c !== col)
        : [...prev.dedupKey, col],
    }));
  };

  const setOverwriteMode = (mode: OverwriteMode) => {
    setState((prev) => ({ ...prev, overwriteMode: mode }));
  };

  const setMappingFor = (sourceColumn: string, target: TargetField) => {
    setState((prev) => ({
      ...prev,
      mappingByColumn: { ...prev.mappingByColumn, [sourceColumn]: target },
    }));
  };

  const resetWizard = () => {
    setState(DEFAULT_STATE);
    setSelectedFile(null);
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(storageKey);
      } catch {
        /* ignore */
      }
    }
  };

  // ==========================================================================
  // Handlers — Server Actions
  // ==========================================================================

  /** Step 1 → Step 2: upload the selected file, validate, auto-suggest mapping */
  const handleUpload = () => {
    if (!selectedFile) {
      toast.error("يرجى اختيار ملف اولا");
      return;
    }
    const formData = new FormData();
    formData.append("file", selectedFile);

    startTransition(async () => {
      try {
        const result = await uploadAndValidateAction(formData);
        // بناء خريطة الربط الاولية من اقتراحات الخادم
        const mappingByColumn: Record<string, TargetField> = {};
        if (result.mapping) {
          for (const entry of result.mapping.entries) {
            mappingByColumn[entry.source_column] = entry.target_field;
          }
        }
        setState((prev) => ({
          ...prev,
          step: 2,
          importId: result.importId,
          previewRows: result.previewRows,
          detectedColumns: result.detectedColumns,
          rowCount: result.rowCount,
          mappingByColumn,
        }));
        toast.success("تم رفع الملف بنجاح");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "خطأ غير معروف";
        toast.error(`فشل الرفع: ${msg}`);
      }
    });
  };

  /** Step 4 → Step 5: persist mapping + settings before confirm */
  const handleSaveMapping = () => {
    if (!state.importId) {
      toast.error("لا يوجد معرف استيراد — يرجى رفع الملف اولا");
      return;
    }

    // التحقق من ربط الحقول المطلوبة
    const mappedTargets: TargetField[] = Object.values(state.mappingByColumn).filter(
      (v): v is TargetField => v !== "ignore"
    );
    const missing = REQUIRED_TARGET_FIELDS.filter(
      (f) => !mappedTargets.includes(f)
    );
    if (missing.length > 0) {
      toast.error(
        `حقول مطلوبة غير مربوطة: ${missing
          .map((f) => TARGET_FIELD_LABELS[f])
          .join("، ")}`
      );
      return;
    }

    // بناء كائن ColumnMapping من الحالة
    const mapping: ColumnMapping = {
      entries: state.detectedColumns.map((col) => {
        const target = state.mappingByColumn[col] ?? "ignore";
        return {
          source_column: col,
          target_field: target,
          data_type: inferDataType(target),
          required: REQUIRED_TARGET_FIELDS.includes(target),
        };
      }),
      auto_suggested: false,
      manually_reviewed: true,
    };

    startTransition(async () => {
      try {
        await saveMappingAction(state.importId as string, mapping, {
          dedup_key: state.dedupKey,
          overwrite_mode: state.overwriteMode,
        });
        setStep(5);
        toast.success("تم حفظ ربط الاعمدة والاعدادات");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "خطأ غير معروف";
        toast.error(`فشل الحفظ: ${msg}`);
      }
    });
  };

  /** Step 5 final: start the import and navigate to the detail page */
  const handleStartImport = () => {
    if (!state.importId) {
      toast.error("لا يوجد معرف استيراد");
      return;
    }
    startTransition(async () => {
      try {
        await startImportAction(state.importId as string);
        const idToOpen = state.importId;
        toast.success("تم بدء الاستيراد");
        resetWizard();
        setOpen(false);
        if (idToOpen) {
          router.push(`/admin/imports/${idToOpen}`);
        } else {
          router.push("/admin/imports");
        }
        router.refresh();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "خطأ غير معروف";
        toast.error(`فشل الاستيراد: ${msg}`);
      }
    });
  };

  const previewHeaders =
    state.detectedColumns.length > 0
      ? state.detectedColumns
      : state.previewRows.length > 0
        ? Object.keys(state.previewRows[0])
        : [];

  // ==========================================================================
  // Next/Prev step handler — injects server-call on specific transitions
  // ==========================================================================

  const onNext = () => {
    if (step === 1) {
      handleUpload();
      return;
    }
    if (step === 4) {
      handleSaveMapping();
      return;
    }
    setStep(step + 1);
  };

  // The caller passes a <Button> (or similar element) as children. We must
  // merge the trigger's button attributes into THAT element instead of
  // wrapping it — otherwise React emits <button><button>, which is invalid
  // HTML and causes a hydration error. Base UI's `render` prop does exactly
  // this merge when given a ReactElement.
  const triggerElement = React.isValidElement(children) ? (
    (children as React.ReactElement)
  ) : (
    <Button className="gap-2">{children}</Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={triggerElement} />
      <DialogContent
        className="sm:max-w-[760px] p-0 overflow-hidden text-right"
        dir="rtl"
      >
        <DialogHeader className="p-6 pb-2 border-b">
          <DialogTitle>معالج استيراد البيانات الذكي</DialogTitle>
        </DialogHeader>

        <div className="py-6 px-6">
          {/* Stepper */}
          <div className="flex items-center justify-between mb-8 relative">
            <div className="absolute top-[14px] left-8 right-8 h-[2px] bg-muted -z-10"></div>
            {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((s) => (
              <div
                key={s}
                className="flex flex-col items-center gap-2 bg-background px-2"
              >
                <div
                  className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm ${
                    step === s
                      ? "bg-primary text-primary-foreground border-2 border-primary"
                      : step > s
                        ? "bg-emerald-500 dark:bg-emerald-600 text-white dark:text-white border-2 border-emerald-500 dark:border-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-700 cursor-pointer"
                        : "bg-muted text-muted-foreground border-2 border-muted hover:border-primary/50 cursor-pointer"
                  }`}
                  onClick={() => s < step && setStep(s)}
                >
                  {step > s ? <CheckCircle2 className="h-4 w-4" /> : s}
                </div>
                <span className="text-[11px] font-medium whitespace-nowrap">
                  {STEP_LABELS[s - 1]}
                </span>
              </div>
            ))}
          </div>

          {/* Content */}
          {step === 1 && (
            <div
              className="border-2 border-dashed border-primary/20 rounded-xl p-10 flex flex-col items-center justify-center text-center hover:bg-muted/50 transition-colors cursor-pointer bg-muted/10 h-64 sm:h-[280px]"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setSelectedFile(f);
                }}
              />
              <UploadCloud className="h-12 w-12 text-primary/50 mb-4" />
              <h3 className="font-semibold text-lg mb-1">
                اسحب وأفلت الملف العقاري هنا
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                صيغة CSV أو TSV مدعومة (بحد أقصى 50MB)
              </p>
              {selectedFile ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="inline-flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-sm">
                    <FileText className="h-4 w-4 text-primary" />
                    <span className="font-medium truncate max-w-[240px]">
                      {selectedFile.name}
                    </span>
                    <span className="text-muted-foreground text-xs tabular-nums">
                      ({(selectedFile.size / 1024).toFixed(0)} KB)
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(null);
                    }}
                  >
                    اختيار ملف آخر
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  className="px-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                >
                  اختيار ملف من الحاسب
                </Button>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3 h-64 sm:h-[280px] overflow-auto pr-2 custom-scrollbar">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Eye className="h-4 w-4" />
                <span>
                  معاينة اول {state.previewRows.length} صفوف من الملف المرفوع (
                  {state.rowCount.toLocaleString("en-US")} صف اجمالي)
                </span>
              </div>
              {state.previewRows.length === 0 ? (
                <div className="text-center text-sm text-muted-foreground py-10">
                  لا توجد بيانات معاينة — قد يكون الملف فارغا.
                </div>
              ) : (
                <div className="border rounded-md overflow-x-auto bg-card">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/50">
                      <tr>
                        {previewHeaders.map((h) => (
                          <th
                            key={h}
                            className="p-2 text-right font-semibold text-muted-foreground whitespace-nowrap dir-ltr"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {state.previewRows.map((row, idx) => (
                        <tr key={idx} className="border-t hover:bg-muted/30">
                          {previewHeaders.map((h) => (
                            <td key={h} className="p-2 whitespace-nowrap">
                              {row[h]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 h-64 sm:h-[280px] overflow-auto pr-2 custom-scrollbar">
              <p className="text-sm text-foreground bg-amber-50 dark:bg-amber-900/20 text-amber-900 dark:text-amber-200 p-3 rounded-lg border border-amber-200 dark:border-amber-900/50">
                قم بتأكيد الربط بين أعمدة ملفك وأعمدة قاعدة البيانات لتجنب أي فقدان
                للبيانات والاستفادة من محرك الذكاء الاصطناعي الخاص بالمنصة.
              </p>
              {previewHeaders.length === 0 ? (
                <div className="text-center text-sm text-muted-foreground py-10">
                  لم يتم الكشف عن اعمدة. يرجى العودة وتحميل الملف.
                </div>
              ) : (
                <div className="border rounded-md overflow-hidden bg-card">
                  <div className="flex items-center justify-between p-3 border-b bg-muted/50">
                    <span className="font-semibold text-xs w-1/2 text-muted-foreground">
                      الاسم في الملف المرفوع
                    </span>
                    <span className="font-semibold text-xs w-1/2 text-left text-muted-foreground">
                      قاعدة بيانات النظام (Target)
                    </span>
                  </div>
                  {previewHeaders.map((col) => {
                    const current =
                      state.mappingByColumn[col] ?? ("ignore" as TargetField);
                    const isRequiredField =
                      REQUIRED_TARGET_FIELDS.includes(current);
                    return (
                      <div
                        key={col}
                        className="flex items-center justify-between p-3 border-b last:border-b-0 hover:bg-muted/30"
                      >
                        <span className="text-sm w-1/2 font-medium dir-ltr text-right truncate">
                          {col}
                        </span>
                        <div className="w-1/2 flex justify-end">
                          <select
                            value={current}
                            onChange={(e) =>
                              setMappingFor(col, e.target.value as TargetField)
                            }
                            className={`flex h-9 w-full max-w-[200px] items-center rounded-md border bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring ${
                              isRequiredField
                                ? "border-emerald-500/60"
                                : "border-input"
                            }`}
                          >
                            {TARGET_FIELD_OPTIONS.map((opt) => (
                              <option key={opt.key} value={opt.key}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5 h-64 sm:h-[280px] overflow-auto pr-2 custom-scrollbar">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Settings2 className="h-4 w-4" />
                <span>اعدادات الاستيراد</span>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">
                  اعمدة مفتاح منع التكرار (dedup_key)
                </label>
                <div className="flex flex-wrap gap-2">
                  {DEDUP_COLUMN_OPTIONS.map((opt) => {
                    const selected = state.dedupKey.includes(opt.key);
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => toggleDedupColumn(opt.key)}
                        className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                          selected
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-muted-foreground border-muted hover:border-primary/50"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">
                  وضع التعامل مع البيانات الموجودة (overwrite_mode)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "skip", label: "تخطي المكررات" },
                      { key: "overwrite", label: "الكتابة فوق" },
                      { key: "append", label: "الحاق" },
                    ] as { key: OverwriteMode; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setOverwriteMode(opt.key)}
                      className={`px-3 py-2 rounded-md text-xs border transition-colors ${
                        state.overwriteMode === opt.key
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-muted hover:border-primary/50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="flex flex-col items-center justify-center p-6 text-center space-y-4 h-64 sm:h-[280px]">
              <div className="h-20 w-20 bg-emerald-50 dark:bg-emerald-900/20 rounded-full flex items-center justify-center mb-2">
                <FileText className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="text-2xl font-bold">كل شيء جاهز للاستيراد!</h3>
              <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
                سيتم معالجة وضخ {state.rowCount.toLocaleString("en-US")} سجل إلى
                قاعدة البيانات. سيقوم محرك استخبارات الأحياء بإعادة حساب الرادار
                والزخم آلياً وتحديث المؤشرات فور الانتهاء.
              </p>
              <div className="text-[11px] text-muted-foreground">
                الوضع: {state.overwriteMode} — مفاتيح dedup: {state.dedupKey.length}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between p-6 border-t bg-muted/10">
          <Button
            variant="ghost"
            disabled={step === 1 || isPending}
            onClick={() => setStep(step - 1)}
          >
            <ArrowRight className="h-4 w-4 ml-2" /> السابق
          </Button>
          {step < TOTAL_STEPS ? (
            <Button onClick={onNext} disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 ml-2 animate-spin" />}
              التالي <ArrowLeft className="h-4 w-4 mr-2" />
            </Button>
          ) : (
            <Button
              className="bg-emerald-600 dark:bg-emerald-700 hover:bg-emerald-700 dark:hover:bg-emerald-800 text-white gap-2 font-bold px-8"
              onClick={handleStartImport}
              disabled={isPending || !state.importId}
            >
              {isPending && <Loader2 className="h-4 w-4 ml-2 animate-spin" />}
              بدء الاستيراد
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ----------------------------------------------------------------------------
// Utility: infer the data type for a target field (mirrors imports.service.ts)
// ----------------------------------------------------------------------------
function inferDataType(field: TargetField): "string" | "number" | "date" {
  switch (field) {
    case "transaction_date":
      return "date";
    case "price":
    case "area_sqm":
    case "price_per_sqm":
    case "latitude":
    case "longitude":
      return "number";
    default:
      return "string";
  }
}
