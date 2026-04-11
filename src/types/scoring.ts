/**
 * Basira AI - Scoring Engine Types
 * انواع محرك التقييم — النظام الاساسي لتصنيف الاحياء
 *
 * يعتمد على 8 اوزان لحساب 6 درجات نهائية
 */

import type { MarketPhase, SignalSeverity } from './database';

// ============================================================================
// الاوزان — Scoring Weights
// ============================================================================

/**
 * اوزان التقييم الثمانية
 * المجموع يجب ان يساوي 1.0
 */
export interface ScoringWeights {
  /** وزن الزخم — 0.20 */
  momentum: number;
  /** وزن السيولة — 0.15 */
  liquidity: number;
  /** وزن حركة الاسعار المتوسطة — 0.15 */
  medianPriceMovement: number;
  /** وزن حركة متوسط الاسعار — 0.10 */
  avgPriceMovement: number;
  /** وزن التقلب — 0.10 */
  volatility: number;
  /** وزن الاتساق — 0.10 */
  consistency: number;
  /** وزن القيمة النسبية — 0.10 */
  relativeValue: number;
  /** وزن مؤشرات المخاطر — 0.10 */
  riskIndicators: number;
}

/** القيم الافتراضية للاوزان */
export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  momentum: 0.20,
  liquidity: 0.15,
  medianPriceMovement: 0.15,
  avgPriceMovement: 0.10,
  volatility: 0.10,
  consistency: 0.10,
  relativeValue: 0.10,
  riskIndicators: 0.10,
};

// ============================================================================
// الاشارات — Signals
// ============================================================================

/** نوع الاشارة المدخلة */
export type SignalCategory =
  | 'momentum'
  | 'liquidity'
  | 'median_price'
  | 'avg_price'
  | 'volatility'
  | 'consistency'
  | 'relative_value'
  | 'risk';

/** اشارة مدخلة لمحرك التقييم */
export interface SignalInput {
  /** تصنيف الاشارة */
  category: SignalCategory;
  /** القيمة الخام */
  raw_value: number;
  /** الفترة الزمنية (بالايام) */
  period_days: number;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف نوع العقار (اختياري) */
  property_type_id?: string;
}

/** نتيجة اشارة بعد المعالجة */
export interface SignalResult {
  /** تصنيف الاشارة */
  category: SignalCategory;
  /** القيمة الخام */
  raw_value: number;
  /** القيمة المُعيّرة (0-100) */
  normalized_value: number;
  /** القيمة الموزونة (بعد تطبيق الوزن) */
  weighted_value: number;
  /** مستوى الثقة */
  confidence: number;
  /** مستوى الحدة */
  severity: SignalSeverity;
  /** وصف تفسيري بالعربية */
  description_ar: string;
}

// ============================================================================
// مراحل السوق — Market Phases
// ============================================================================

/** اعادة تصدير مرحلة السوق من database.ts */
export type { MarketPhase } from './database';

/** تسميات مراحل السوق بالعربية */
export const MARKET_PHASE_LABELS: Record<MarketPhase, string> = {
  rising: 'صاعد',
  stable: 'مستقر',
  overheated: 'محموم',
  weak: 'ضعيف',
  early_opportunity: 'فرصة مبكرة',
};

/** الوان مراحل السوق */
export const MARKET_PHASE_COLORS: Record<MarketPhase, string> = {
  rising: '#10B981',
  stable: '#6366F1',
  overheated: '#EF4444',
  weak: '#94A3B8',
  early_opportunity: '#F59E0B',
};

/** شرط تصنيف مرحلة السوق */
export interface MarketPhaseCondition {
  /** المرحلة */
  phase: MarketPhase;
  /** الحد الادنى للزخم */
  momentum_min?: number;
  /** الحد الاقصى للزخم */
  momentum_max?: number;
  /** الحد الادنى للدرجة الكلية */
  overall_min?: number;
  /** الحد الاقصى للدرجة الكلية */
  overall_max?: number;
  /** الحد الادنى للتقلب */
  volatility_min?: number;
  /** الحد الاقصى للتقلب */
  volatility_max?: number;
  /** الحد الادنى للسيولة */
  liquidity_min?: number;
  /** الحد الاقصى للسيولة */
  liquidity_max?: number;
  /** الحد الادنى للقيمة النسبية */
  relative_value_min?: number;
  /** الحد الاقصى للقيمة النسبية */
  relative_value_max?: number;
  /** وصف الشرط بالعربية */
  description_ar: string;
}

/**
 * شروط تصنيف المراحل الافتراضية — من خطة التنفيذ
 *
 * | المرحلة | الشرط |
 * |---------|-------|
 * | صاعد | الزخم > 70 والكلي > 60 |
 * | مستقر | الزخم 40-60 والتقلب < 40 |
 * | محموم | الزخم > 80 والتقلب > 70 |
 * | ضعيف | الزخم < 30 والسيولة < 40 |
 * | فرصة مبكرة | الزخم 50-70 والكلي < 50 والقيمة النسبية > 60 |
 */
export const DEFAULT_PHASE_CONDITIONS: MarketPhaseCondition[] = [
  {
    phase: 'rising',
    momentum_min: 70,
    overall_min: 60,
    description_ar: 'الزخم اعلى من 70 والدرجة الكلية اعلى من 60',
  },
  {
    phase: 'stable',
    momentum_min: 40,
    momentum_max: 60,
    volatility_max: 40,
    description_ar: 'الزخم بين 40 و60 والتقلب اقل من 40',
  },
  {
    phase: 'overheated',
    momentum_min: 80,
    volatility_min: 70,
    description_ar: 'الزخم اعلى من 80 والتقلب اعلى من 70',
  },
  {
    phase: 'weak',
    momentum_max: 30,
    liquidity_max: 40,
    description_ar: 'الزخم اقل من 30 والسيولة اقل من 40',
  },
  {
    phase: 'early_opportunity',
    momentum_min: 50,
    momentum_max: 70,
    overall_max: 50,
    relative_value_min: 60,
    description_ar: 'الزخم بين 50 و70 والدرجة الكلية اقل من 50 والقيمة النسبية اعلى من 60',
  },
];

// ============================================================================
// المخرجات — Scoring Output
// ============================================================================

/** مخرجات محرك التقييم — الدرجات الست */
export interface ScoringOutput {
  /** الدرجة الكلية (0-100) */
  overall_score: number;
  /** درجة الفرصة (0-100) */
  opportunity_score: number;
  /** درجة المخاطر (0-100) */
  risk_score: number;
  /** درجة السيولة (0-100) */
  liquidity_score: number;
  /** درجة الزخم (0-100) */
  momentum_score: number;
  /** ثقة التسعير (0-100) */
  pricing_confidence: number;
}

/** بطاقة تقييم الحي الشاملة */
export interface NeighborhoodScorecard {
  /** معرف الحي */
  neighborhood_id: string;
  /** اسم الحي بالعربية */
  neighborhood_name_ar: string;
  /** اسم المدينة بالعربية */
  city_name_ar: string;
  /** الدرجات الست */
  scores: ScoringOutput;
  /** مرحلة السوق */
  market_phase: MarketPhase;
  /** مستوى الثقة في المرحلة */
  phase_confidence: number;
  /** تفاصيل الاشارات */
  signals: SignalResult[];
  /** الاوزان المستخدمة */
  weights: ScoringWeights;
  /** تاريخ الحساب */
  calculated_at: string;
  /** ملخص تحليلي بالعربية */
  summary_ar: string;
}

// ============================================================================
// اعدادات المحرك — Engine Configuration
// ============================================================================

/** اعدادات محرك التقييم */
export interface ScoringEngineConfig {
  /** الاوزان المخصصة (اختياري — يستخدم الافتراضي عند عدم التحديد) */
  weights?: Partial<ScoringWeights>;
  /** شروط المراحل المخصصة (اختياري) */
  phase_conditions?: MarketPhaseCondition[];
  /** الحد الادنى لعدد الصفقات لحساب موثوق */
  min_transactions: number;
  /** الفترة الزمنية الافتراضية بالايام */
  default_period_days: number;
}

/** الاعدادات الافتراضية لمحرك التقييم */
export const DEFAULT_ENGINE_CONFIG: ScoringEngineConfig = {
  weights: DEFAULT_SCORING_WEIGHTS,
  phase_conditions: DEFAULT_PHASE_CONDITIONS,
  min_transactions: 10,
  default_period_days: 90,
};
