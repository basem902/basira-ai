/**
 * Basira AI - Report Types
 * انواع التقارير والمذكرات ومساعد الاستحواذ والمحاكي
 */

import type {
  ReportType,
  ReportStatus,
  MemoStatus,
  MemoType,
  MarketPhase,
} from './database';
import type { ScoringOutput } from './scoring';

// Re-export from database for convenience
export type { ReportType, ReportStatus, MemoStatus, MemoType } from './database';

// ============================================================================
// التقارير — Reports
// ============================================================================

/** تسميات انواع التقارير بالعربية */
export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  market_overview: 'نظرة عامة على السوق',
  neighborhood_analysis: 'تحليل الحي',
  investment_opportunity: 'فرصة استثمارية',
  comparative: 'تحليل مقارن',
  custom: 'مخصص',
};

/** تسميات حالات التقارير بالعربية */
export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  draft: 'مسودة',
  in_progress: 'قيد الاعداد',
  completed: 'مكتمل',
  published: 'منشور',
  archived: 'مؤرشف',
};

/** العلامة التجارية للتقرير */
export interface ReportBranding {
  /** رابط الشعار */
  logo_url: string | null;
  /** اللون الاساسي */
  primary_color: string;
  /** اللون الثانوي */
  secondary_color: string;
  /** اسم الخط */
  font_family: string;
  /** نص تذييل الصفحة */
  footer_text: string;
  /** اسم الشركة */
  company_name: string;
  /** اسم الشركة بالعربية */
  company_name_ar: string;
}

/** مدخلات انشاء تقرير */
export interface CreateReportInput {
  /** عنوان التقرير */
  title: string;
  /** وصف التقرير */
  description?: string;
  /** نوع التقرير */
  type: ReportType;
  /** معرف الحي (اختياري) */
  neighborhood_id?: string;
  /** معرف ملف العلامة التجارية */
  branding_profile_id?: string;
}

/** مدخلات انشاء قسم تقرير */
export interface CreateReportSectionInput {
  /** معرف التقرير */
  report_id: string;
  /** عنوان القسم */
  title: string;
  /** المحتوى */
  content: string;
  /** ترتيب العرض */
  sort_order: number;
  /** نوع القسم */
  section_type: string;
  /** بيانات اضافية */
  data?: Record<string, unknown>;
}

// ============================================================================
// مذكرات الاستثمار — Investment Memos
// ============================================================================

/** تسميات حالات المذكرات بالعربية */
export const MEMO_STATUS_LABELS: Record<MemoStatus, string> = {
  draft: 'مسودة',
  in_review: 'قيد المراجعة',
  approved: 'معتمدة',
  rejected: 'مرفوضة',
  published: 'منشورة',
  archived: 'مؤرشفة',
};

/** تسميات انواع المذكرات بالعربية */
export const MEMO_TYPE_LABELS: Record<MemoType, string> = {
  acquisition: 'استحواذ',
  development: 'تطوير',
  disposition: 'تصرف',
  general: 'عام',
};

/** مدخلات انشاء مذكرة استثمارية */
export interface CreateMemoInput {
  /** العنوان */
  title: string;
  /** المحتوى */
  content: string;
  /** النوع */
  type: MemoType;
  /** معرف الحي */
  neighborhood_id?: string;
  /** معرف نوع العقار */
  property_type_id?: string;
  /** بيانات مالية */
  financial_data?: Record<string, unknown>;
}

// ============================================================================
// مساعد الاستحواذ — Land Assessment
// ============================================================================

/** مدخلات تقييم الارض */
export interface LandAssessmentInput {
  /** عنوان التقييم */
  title: string;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف نوع العقار */
  property_type_id?: string;
  /** المساحة بالمتر المربع */
  area_sqm: number;
  /** السعر المطلوب (اختياري) */
  asking_price?: number;
  /** نوع الاستخدام المقترح */
  proposed_use?: string;
  /** عدد الوحدات المقترحة */
  proposed_units?: number;
  /** تكلفة البناء المتوقعة لكل متر مربع */
  construction_cost_per_sqm?: number;
  /** نسبة البناء المسموحة */
  building_ratio?: number;
  /** عدد الادوار المسموحة */
  max_floors?: number;
  /** ملاحظات اضافية */
  notes?: string;
}

/** مخرجات تقييم الارض */
export interface LandAssessmentOutput {
  /** السعر العادل المقدر */
  fair_value: number;
  /** سعر المتر المربع العادل */
  fair_price_per_sqm: number;
  /** نسبة الفرق عن السعر المطلوب */
  price_gap_pct: number | null;
  /** التوصية */
  recommendation: 'buy' | 'negotiate' | 'avoid' | 'hold';
  /** التوصية بالعربية */
  recommendation_ar: string;
  /** الدرجات ذات الصلة */
  scores: ScoringOutput;
  /** مرحلة السوق */
  market_phase: MarketPhase;
  /** تحليل الجدوى المالية */
  financial_analysis: LandFinancialAnalysis | null;
  /** ملخص التقييم بالعربية */
  summary_ar: string;
  /** نقاط القوة */
  strengths: string[];
  /** نقاط الضعف */
  weaknesses: string[];
  /** المخاطر */
  risks: string[];
}

/** تحليل الجدوى المالية للارض */
export interface LandFinancialAnalysis {
  /** تكلفة الارض */
  land_cost: number;
  /** تكلفة البناء المتوقعة */
  construction_cost: number;
  /** التكلفة الاجمالية */
  total_cost: number;
  /** الايرادات المتوقعة */
  expected_revenue: number;
  /** صافي الربح المتوقع */
  net_profit: number;
  /** نسبة العائد على الاستثمار */
  roi_pct: number;
  /** فترة الاسترداد بالاشهر */
  payback_period_months: number;
  /** سعر البيع المتوقع لكل متر مربع */
  expected_sale_price_per_sqm: number;
}

// ============================================================================
// محاكي السيناريوهات — Scenario Simulator
// ============================================================================

/** نوع السيناريو */
export type ScenarioType =
  | 'price_change'
  | 'supply_change'
  | 'demand_change'
  | 'policy_change'
  | 'infrastructure'
  | 'custom';

/** تسميات انواع السيناريوهات بالعربية */
export const SCENARIO_TYPE_LABELS: Record<ScenarioType, string> = {
  price_change: 'تغير في الاسعار',
  supply_change: 'تغير في العرض',
  demand_change: 'تغير في الطلب',
  policy_change: 'تغير تنظيمي',
  infrastructure: 'مشروع بنية تحتية',
  custom: 'سيناريو مخصص',
};

/** سيناريو محاكاة */
export interface SimulationScenario {
  /** نوع السيناريو */
  type: ScenarioType;
  /** عنوان السيناريو */
  title: string;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف نوع العقار (اختياري) */
  property_type_id?: string;
  /** المعاملات */
  parameters: SimulationParameters;
}

/** معاملات المحاكاة */
export interface SimulationParameters {
  /** نسبة التغير في السعر */
  price_change_pct?: number;
  /** نسبة التغير في حجم العرض */
  supply_change_pct?: number;
  /** نسبة التغير في الطلب */
  demand_change_pct?: number;
  /** فترة المحاكاة بالاشهر */
  period_months: number;
  /** سعر الفائدة المتوقع */
  interest_rate?: number;
  /** معاملات مخصصة */
  custom_params?: Record<string, number>;
}

/** نتائج المحاكاة */
export interface SimulationResult {
  /** السيناريو المدخل */
  scenario: SimulationScenario;
  /** السعر المتوقع بعد الفترة */
  projected_price: number;
  /** نسبة التغير المتوقعة */
  projected_change_pct: number;
  /** الدرجات المتوقعة */
  projected_scores: ScoringOutput;
  /** المرحلة المتوقعة */
  projected_phase: MarketPhase;
  /** سلسلة الاسعار الشهرية المتوقعة */
  monthly_projections: MonthlyProjection[];
  /** مستوى الثقة (0-100) */
  confidence: number;
  /** ملخص النتائج بالعربية */
  summary_ar: string;
  /** تحذيرات */
  warnings: string[];
}

/** توقعات شهرية */
export interface MonthlyProjection {
  /** الشهر (YYYY-MM) */
  month: string;
  /** السعر المتوقع */
  projected_price: number;
  /** الحد الاعلى */
  upper_bound: number;
  /** الحد الادنى */
  lower_bound: number;
  /** حجم الصفقات المتوقع */
  projected_volume: number;
}

// ============================================================================
// الرابط المشترك — Shared Report Link
// ============================================================================

/** مدخلات انشاء رابط مشترك */
export interface CreateSharedLinkInput {
  /** معرف التقرير */
  report_id: string;
  /** مدة الصلاحية بالايام (اختياري) */
  expires_in_days?: number;
}

/** بيانات التقرير المشترك عند فتح الرابط */
export interface SharedReportView {
  /** عنوان التقرير */
  title: string;
  /** وصف التقرير */
  description: string | null;
  /** نوع التقرير */
  type: ReportType;
  /** الاقسام */
  sections: {
    title: string;
    content: string;
    sort_order: number;
    section_type: string;
  }[];
  /** العلامة التجارية */
  branding: ReportBranding | null;
  /** تاريخ النشر */
  published_at: string | null;
}
