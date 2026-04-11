/**
 * Basira AI - AI Insight Types
 * انواع الرؤى والمحتوى الذكي — طبقة الذكاء الاصطناعي
 *
 * MVP: قواعد + قوالب عربية
 * المستقبل: تكامل مع LLM
 */

import type {
  InsightType,
  InsightStatus,
  MarketPhase,
} from './database';
import type { ScoringOutput } from './scoring';

// Re-export for convenience
export type { InsightType, InsightStatus } from './database';

// ============================================================================
// تعداد انواع الرؤى — Insight Type Details
// ============================================================================

/** تفاصيل نوع الرؤية */
export interface InsightTypeInfo {
  /** معرف النوع */
  type: InsightType;
  /** التسمية بالعربية */
  label_ar: string;
  /** التسمية بالانجليزية */
  label_en: string;
  /** الوصف بالعربية */
  description_ar: string;
  /** الايقونة */
  icon: string;
}

/** قائمة انواع الرؤى مع التفاصيل */
export const INSIGHT_TYPES: InsightTypeInfo[] = [
  {
    type: 'executive_summary',
    label_ar: 'ملخص تنفيذي',
    label_en: 'Executive Summary',
    description_ar: 'نظرة عامة على حالة السوق والاتجاهات الرئيسية',
    icon: 'FileText',
  },
  {
    type: 'investment_memo',
    label_ar: 'مذكرة استثمارية',
    label_en: 'Investment Memo',
    description_ar: 'تحليل فرصة استثمارية محددة مع التوصيات',
    icon: 'TrendingUp',
  },
  {
    type: 'neighborhood_diagnosis',
    label_ar: 'تشخيص الحي',
    label_en: 'Neighborhood Diagnosis',
    description_ar: 'تقييم شامل لحالة الحي وديناميكيات السوق',
    icon: 'MapPin',
  },
  {
    type: 'pricing_narrative',
    label_ar: 'تفسير التسعير',
    label_en: 'Pricing Narrative',
    description_ar: 'تحليل حركة الاسعار والعوامل المؤثرة',
    icon: 'DollarSign',
  },
  {
    type: 'feasibility_summary',
    label_ar: 'ملخص جدوى',
    label_en: 'Feasibility Summary',
    description_ar: 'تقييم جدوى الاستحواذ او التطوير',
    icon: 'ClipboardCheck',
  },
];

// ============================================================================
// القوالب — Insight Templates
// ============================================================================

/** قالب رؤية — يحدد هيكل المحتوى المولد */
export interface InsightTemplate {
  /** معرف القالب */
  id: string;
  /** نوع الرؤية المستهدف */
  type: InsightType;
  /** اسم القالب بالعربية */
  name_ar: string;
  /** اقسام القالب */
  sections: InsightTemplateSection[];
  /** المتغيرات المطلوبة */
  required_variables: string[];
  /** نسخة القالب */
  version: string;
}

/** قسم من قالب الرؤية */
export interface InsightTemplateSection {
  /** معرف القسم */
  key: string;
  /** عنوان القسم بالعربية */
  title_ar: string;
  /** نص القالب مع متغيرات {{variable}} */
  template: string;
  /** ترتيب العرض */
  sort_order: number;
  /** هل القسم اجباري */
  required: boolean;
}

// ============================================================================
// المدخلات — Insight Generation Input
// ============================================================================

/** بيانات السوق المطلوبة لتوليد رؤية */
export interface InsightMarketContext {
  /** معرف الحي */
  neighborhood_id: string;
  /** اسم الحي بالعربية */
  neighborhood_name_ar: string;
  /** اسم المدينة بالعربية */
  city_name_ar: string;
  /** الدرجات */
  scores: ScoringOutput;
  /** مرحلة السوق */
  market_phase: MarketPhase;
  /** متوسط السعر الحالي */
  avg_price: number;
  /** الوسيط الحالي */
  median_price: number;
  /** عدد الصفقات في الفترة */
  transaction_count: number;
  /** نسبة التغير في متوسط السعر */
  price_change_pct: number;
  /** نسبة التغير في حجم الصفقات */
  volume_change_pct: number;
}

/** مدخلات توليد الرؤية */
export interface GeneratedInsightInput {
  /** نوع الرؤية المطلوبة */
  type: InsightType;
  /** معرف المنظمة */
  organization_id: string;
  /** سياق السوق */
  market_context: InsightMarketContext;
  /** معرف القالب المخصص (اختياري) */
  template_id?: string;
  /** متغيرات اضافية مخصصة */
  custom_variables?: Record<string, string | number>;
  /** اللغة المطلوبة */
  language?: 'ar' | 'en';
}

/** مخرجات توليد الرؤية */
export interface GeneratedInsightOutput {
  /** العنوان المولد */
  title: string;
  /** المحتوى المولد */
  content: string;
  /** الاقسام المولدة */
  sections: GeneratedInsightSection[];
  /** البيانات الوصفية */
  metadata: InsightMetadata;
}

/** قسم مولد من الرؤية */
export interface GeneratedInsightSection {
  /** مفتاح القسم */
  key: string;
  /** عنوان القسم */
  title: string;
  /** محتوى القسم */
  content: string;
  /** ترتيب العرض */
  sort_order: number;
}

// ============================================================================
// البيانات الوصفية — Insight Metadata
// ============================================================================

/** بيانات وصفية للرؤية المولدة */
export interface InsightMetadata {
  /** طريقة التوليد */
  generation_method: 'template' | 'llm' | 'hybrid';
  /** معرف القالب المستخدم */
  template_id: string | null;
  /** نموذج الذكاء الاصطناعي المستخدم (في حالة LLM) */
  model_id: string | null;
  /** نسخة المحرك */
  engine_version: string;
  /** مدة التوليد بالمللي ثانية */
  generation_time_ms: number;
  /** عدد نقاط البيانات المستخدمة */
  data_points_count: number;
  /** فترة البيانات */
  data_period: {
    from: string;
    to: string;
  };
  /** مستوى الثقة (0-100) */
  confidence_score: number;
  /** تحذيرات (اختياري) */
  warnings: string[] | null;
}

// ============================================================================
// اعدادات المنسق — Orchestrator Config
// ============================================================================

/** اعدادات منسق التوليد */
export interface InsightOrchestratorConfig {
  /** الطريقة الافتراضية للتوليد */
  default_method: 'template' | 'llm' | 'hybrid';
  /** الحد الادنى لنقاط البيانات */
  min_data_points: number;
  /** اللغة الافتراضية */
  default_language: 'ar' | 'en';
  /** نسخة المحرك */
  engine_version: string;
}

/** الاعدادات الافتراضية للمنسق */
export const DEFAULT_ORCHESTRATOR_CONFIG: InsightOrchestratorConfig = {
  default_method: 'template',
  min_data_points: 5,
  default_language: 'ar',
  engine_version: '1.0.0',
};
