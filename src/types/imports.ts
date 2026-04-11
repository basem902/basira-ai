/**
 * Basira AI - Import Types
 * انواع استيراد البيانات — خط الاستيعاب التشغيلي
 *
 * يدعم دورة حياة كاملة: رفع ← تحقق ← ربط ← استيراد ← اكتمال/فشل/تراجع
 */

import type {
  ImportStatusType,
  ImportLogLevel,
  DatasetImport,
} from './database';

// Re-export from database
export type { ImportStatusType, ImportLogLevel } from './database';

// ============================================================================
// حالة الاستيراد — Import Status
// ============================================================================

/** تسميات حالات الاستيراد بالعربية */
export const IMPORT_STATUS_LABELS: Record<ImportStatusType, string> = {
  pending: 'في الانتظار',
  validating: 'جاري التحقق',
  mapping: 'ربط الاعمدة',
  importing: 'جاري الاستيراد',
  completed: 'مكتمل',
  failed: 'فشل',
  rolled_back: 'تم التراجع',
};

/** الوان حالات الاستيراد */
export const IMPORT_STATUS_COLORS: Record<ImportStatusType, string> = {
  pending: '#94A3B8',
  validating: '#6366F1',
  mapping: '#818CF8',
  importing: '#F59E0B',
  completed: '#10B981',
  failed: '#EF4444',
  rolled_back: '#94A3B8',
};

// ============================================================================
// مهمة الاستيراد — Import Job
// ============================================================================

/**
 * مهمة استيراد — تمثيل كامل لسجل dataset_imports
 * يطابق هيكل جدول قاعدة البيانات
 */
export interface ImportJob extends DatasetImport {
  /** نسبة الاكتمال المحسوبة */
  progress_pct?: number;
}

// ============================================================================
// ربط الاعمدة — Column Mapping
// ============================================================================

/** الحقول المستهدفة في النظام */
export type TargetField =
  | 'transaction_date'
  | 'price'
  | 'area_sqm'
  | 'price_per_sqm'
  | 'neighborhood_name'
  | 'neighborhood_name_ar'
  | 'district_name'
  | 'city_name'
  | 'property_type'
  | 'source'
  | 'latitude'
  | 'longitude'
  | 'ignore';

/** تسميات الحقول المستهدفة بالعربية */
export const TARGET_FIELD_LABELS: Record<TargetField, string> = {
  transaction_date: 'تاريخ الصفقة',
  price: 'السعر',
  area_sqm: 'المساحة (م\u00b2)',
  price_per_sqm: 'سعر المتر المربع',
  neighborhood_name: 'اسم الحي (انجليزي)',
  neighborhood_name_ar: 'اسم الحي (عربي)',
  district_name: 'اسم المنطقة',
  city_name: 'اسم المدينة',
  property_type: 'نوع العقار',
  source: 'المصدر',
  latitude: 'خط العرض',
  longitude: 'خط الطول',
  ignore: 'تجاهل',
};

/** ادخال ربط عمود واحد */
export interface ColumnMappingEntry {
  /** اسم العمود في ملف CSV */
  source_column: string;
  /** الحقل المستهدف في النظام */
  target_field: TargetField;
  /** نوع البيانات المتوقع */
  data_type: 'string' | 'number' | 'date';
  /** هل هذا العمود اجباري */
  required: boolean;
  /** قيمة افتراضية عند الغياب */
  default_value?: string | number;
  /** تحويل مطبق */
  transform?: ColumnTransform;
}

/** تحويل مطبق على العمود */
export interface ColumnTransform {
  /** نوع التحويل */
  type: 'trim' | 'uppercase' | 'lowercase' | 'number_parse' | 'date_parse' | 'replace' | 'custom';
  /** معاملات التحويل */
  params?: Record<string, string>;
}

/** خريطة ربط الاعمدة الكاملة */
export interface ColumnMapping {
  /** قائمة عمليات الربط */
  entries: ColumnMappingEntry[];
  /** هل تم اقتراحها تلقائيا */
  auto_suggested: boolean;
  /** هل تم مراجعتها يدويا */
  manually_reviewed: boolean;
}

// ============================================================================
// التحقق — Validation
// ============================================================================

/** خطأ تحقق لصف واحد */
export interface ImportValidationError {
  /** رقم الصف */
  row_number: number;
  /** اسم العمود */
  column: string;
  /** القيمة المرفوضة */
  value: string | null;
  /** رسالة الخطأ بالعربية */
  message_ar: string;
  /** رسالة الخطأ بالانجليزية */
  message_en: string;
  /** مستوى الخطورة */
  severity: 'error' | 'warning';
}

/** نتيجة التحقق من الملف */
export interface FileValidationResult {
  /** هل الملف صالح */
  is_valid: boolean;
  /** عدد الصفوف */
  row_count: number;
  /** حجم الملف بالبايت */
  file_size: number;
  /** اسماء الاعمدة المكتشفة */
  detected_columns: string[];
  /** الاخطاء */
  errors: ImportValidationError[];
  /** التحذيرات */
  warnings: ImportValidationError[];
  /** عينة من البيانات (اول 10 صفوف) */
  preview_rows: Record<string, string>[];
}

// ============================================================================
// التقدم — Progress
// ============================================================================

/** حالة تقدم الاستيراد */
export interface ImportProgress {
  /** معرف الاستيراد */
  import_id: string;
  /** الحالة الحالية */
  status: ImportStatusType;
  /** اجمالي الصفوف */
  total_rows: number;
  /** الصفوف المعالجة */
  processed_rows: number;
  /** الصفوف الناجحة */
  imported_rows: number;
  /** الصفوف الفاشلة */
  failed_rows: number;
  /** الصفوف المكررة */
  duplicate_rows: number;
  /** نسبة الاكتمال (0-100) */
  progress_pct: number;
  /** الوقت المنقضي بالثواني */
  elapsed_seconds: number;
  /** الوقت المتوقع المتبقي بالثواني */
  estimated_remaining_seconds: number | null;
  /** الدفعة الحالية */
  current_batch: number;
  /** اجمالي الدفعات */
  total_batches: number;
  /** اخر خطأ */
  last_error: string | null;
}

// ============================================================================
// سجل الاستيراد — Import Log
// ============================================================================

/** ادخال سجل استيراد — مُوسع بتفاصيل اضافية */
export interface ImportLogEntry {
  /** المعرف */
  id: string;
  /** معرف الاستيراد */
  import_id: string;
  /** مستوى السجل */
  level: ImportLogLevel;
  /** الرسالة */
  message: string;
  /** رقم الصف (اختياري) */
  row_number: number | null;
  /** الطابع الزمني */
  created_at: string;
}

// ============================================================================
// واجهة معالج الاستيراد — Import Wizard
// ============================================================================

/** خطوة في معالج الاستيراد (5 خطوات) */
export type ImportWizardStep =
  | 'upload'
  | 'preview'
  | 'mapping'
  | 'settings'
  | 'confirm';

/** تسميات خطوات المعالج بالعربية */
export const IMPORT_WIZARD_STEP_LABELS: Record<ImportWizardStep, string> = {
  upload: 'رفع الملف',
  preview: 'معاينة البيانات',
  mapping: 'ربط الاعمدة',
  settings: 'الاعدادات',
  confirm: 'تاكيد وبدء',
};

/** حالة معالج الاستيراد */
export interface ImportWizardState {
  /** الخطوة الحالية */
  current_step: ImportWizardStep;
  /** معرف الاستيراد (بعد الرفع) */
  import_id: string | null;
  /** الملف المرفوع */
  file: File | null;
  /** نتيجة التحقق */
  validation_result: FileValidationResult | null;
  /** خريطة الربط */
  column_mapping: ColumnMapping | null;
  /** اعدادات الاستيراد */
  settings: ImportSettings;
  /** خطأ */
  error: string | null;
}

/** اعدادات الاستيراد */
export interface ImportSettings {
  /** مفتاح منع التكرار */
  dedup_key: string[];
  /** وضع الكتابة فوق البيانات الموجودة */
  overwrite_mode: 'skip' | 'overwrite' | 'append';
  /** حجم الدفعة (عدد الصفوف في كل دفعة) */
  batch_size: number;
  /** التحقق الصارم من البيانات */
  strict_validation: boolean;
}

/** اعدادات الاستيراد الافتراضية */
export const DEFAULT_IMPORT_SETTINGS: ImportSettings = {
  dedup_key: ['transaction_date', 'price', 'area_sqm', 'neighborhood_name'],
  overwrite_mode: 'skip',
  batch_size: 500,
  strict_validation: true,
};
