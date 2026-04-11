/**
 * Basira AI - Common / Shared Types
 * انواع مشتركة تُستخدم عبر المنصة
 */

import type { UserRole, OrgMemberRole } from './database';

// Re-export for convenience
export type { UserRole, OrgMemberRole } from './database';

// ============================================================================
// التصفح والصفحات — Pagination
// ============================================================================

/** معاملات التصفح */
export interface Pagination {
  /** رقم الصفحة الحالية (تبدأ من 1) */
  page: number;
  /** عدد العناصر في الصفحة */
  per_page: number;
}

/** استجابة مُقسمة الى صفحات */
export interface PaginatedResponse<T> {
  /** البيانات */
  data: T[];
  /** العدد الاجمالي */
  total: number;
  /** الصفحة الحالية */
  page: number;
  /** عدد العناصر في الصفحة */
  per_page: number;
  /** اجمالي الصفحات */
  total_pages: number;
  /** هل يوجد صفحة تالية */
  has_next: boolean;
  /** هل يوجد صفحة سابقة */
  has_prev: boolean;
}

// ============================================================================
// استجابات API — API Responses
// ============================================================================

/** استجابة API ناجحة */
export interface ApiResponse<T> {
  /** البيانات */
  data: T;
  /** رسالة (اختياري) */
  message?: string;
  /** هل العملية ناجحة */
  success: true;
}

/** خطأ API */
export interface ApiError {
  /** رسالة الخطأ */
  message: string;
  /** رمز الخطأ */
  code: string;
  /** تفاصيل اضافية */
  details?: Record<string, unknown>;
  /** هل العملية فاشلة */
  success: false;
}

/** استجابة API عامة — ناجحة او فاشلة */
export type ApiResult<T> = ApiResponse<T> | ApiError;

// ============================================================================
// الفلترة والترتيب — Filtering & Sorting
// ============================================================================

/** اتجاه الترتيب */
export type SortDirection = 'asc' | 'desc';

/** اعدادات الترتيب */
export interface SortConfig {
  /** اسم الحقل */
  field: string;
  /** الاتجاه */
  direction: SortDirection;
}

/** معاملات الفلترة الاساسية */
export interface FilterParams {
  /** نص البحث */
  search?: string;
  /** معرف المدينة */
  city_id?: string;
  /** معرف المنطقة */
  district_id?: string;
  /** معرف الحي */
  neighborhood_id?: string;
  /** معرف نوع العقار */
  property_type_id?: string;
  /** مرحلة السوق */
  market_phase?: string;
  /** نطاق الدرجة الكلية */
  score_min?: number;
  score_max?: number;
  /** نطاق التاريخ */
  date_from?: string;
  date_to?: string;
  /** الحالة */
  status?: string;
  /** فلاتر اضافية مخصصة */
  [key: string]: string | number | boolean | undefined;
}

// ============================================================================
// النطاق الزمني — Date Range
// ============================================================================

/** نطاق زمني */
export interface DateRange {
  /** تاريخ البداية (ISO string) */
  from: string;
  /** تاريخ النهاية (ISO string) */
  to: string;
}

/** فترات زمنية مسبقة التحديد */
export type PresetDateRange =
  | '7d'
  | '30d'
  | '90d'
  | '180d'
  | '1y'
  | 'ytd'
  | 'all';

/** تسميات الفترات الزمنية بالعربية */
export const DATE_RANGE_LABELS: Record<PresetDateRange, string> = {
  '7d': 'اخر 7 ايام',
  '30d': 'اخر 30 يوم',
  '90d': 'اخر 3 اشهر',
  '180d': 'اخر 6 اشهر',
  '1y': 'اخر سنة',
  'ytd': 'منذ بداية السنة',
  'all': 'كل الفترات',
};

// ============================================================================
// عناصر واجهة المستخدم — UI Elements
// ============================================================================

/** عنصر قائمة منسدلة */
export interface SelectOption<T = string> {
  /** القيمة */
  value: T;
  /** التسمية المعروضة */
  label: string;
  /** التسمية بالعربية (اختياري) */
  label_ar?: string;
  /** هل العنصر معطل */
  disabled?: boolean;
  /** ايقونة (اختياري) */
  icon?: string;
}

/** عنصر تنقل */
export interface NavItem {
  /** التسمية */
  label: string;
  /** التسمية بالعربية */
  label_ar: string;
  /** المسار */
  href: string;
  /** اسم الايقونة */
  icon: string;
  /** شارة (عدد الاشعارات مثلا) */
  badge?: number;
  /** الادوار المسموح لها */
  roles?: UserRole[];
  /** عناصر فرعية */
  children?: NavItem[];
}

// ============================================================================
// تسميات الادوار بالعربية — Role Labels
// ============================================================================

/** تسميات ادوار المستخدمين بالعربية */
export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: 'مدير النظام',
  analyst: 'محلل',
  investor: 'مستثمر',
  developer_client: 'عميل تطوير',
  advisory_client: 'عميل استشارات',
};

/** تسميات ادوار اعضاء المنظمة بالعربية */
export const ORG_MEMBER_ROLE_LABELS: Record<OrgMemberRole, string> = {
  owner: 'المالك',
  admin: 'مدير',
  member: 'عضو',
};

// ============================================================================
// انواع مساعدة — Utility Types
// ============================================================================

/** جعل بعض الحقول اختيارية */
export type PartialBy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

/** جعل بعض الحقول اجبارية */
export type RequiredBy<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

/** نوع الادخال — بدون الحقول المولدة تلقائيا */
export type CreateInput<T> = Omit<T, 'id' | 'created_at' | 'updated_at'>;

/** نوع التحديث — كل الحقول اختيارية ما عدا المعرف */
export type UpdateInput<T> = Partial<Omit<T, 'id' | 'created_at'>> & { id: string };

/** اللغة المدعومة */
export type SupportedLanguage = 'ar' | 'en';

/** الثيم */
export type Theme = 'light' | 'dark' | 'system';
