/**
 * Basira AI - Volatility Signal
 * اشارة التقلب — قياس استقرار الاسعار
 *
 * المدخلات: تاريخ الاسعار
 * المخرجات: درجة 0-100
 *
 * هام: العلاقة عكسية — تقلب اعلى = درجة اقل (مخاطر اعلى)
 */

import type { SignalSeverity } from '@/types/database';

// ============================================================================
// الانواع — Types
// ============================================================================

/** مدخلات حساب التقلب */
export interface VolatilityInput {
  /** اسعار المتر المربع عبر الزمن (مرتبة زمنيا) */
  prices: number[];
  /** اسعار مقارنة من مناطق مشابهة (اختياري — لحساب التقلب النسبي) */
  benchmarkPrices?: number[];
}

/** مخرجات حساب التقلب */
export interface VolatilityResult {
  /** الدرجة المُعيّرة (0-100) — اعلى = اقل تقلبا = اكثر استقرارا */
  score: number;
  /** معامل الاختلاف (CV) — الانحراف المعياري / المتوسط */
  coefficientOfVariation: number;
  /** نطاق السعر (اعلى - ادنى) */
  priceRange: number;
  /** نسبة نطاق السعر الى المتوسط */
  priceRangePercent: number;
  /** الانحراف المعياري */
  standardDeviation: number;
  /** مستوى الثقة (0-1) */
  confidence: number;
  /** مستوى الحدة */
  severity: SignalSeverity;
  /** وصف بالعربية */
  descriptionAr: string;
}

// ============================================================================
// ثوابت — Constants
// ============================================================================

/** الحد الادنى لنقاط البيانات المطلوبة */
const MIN_DATA_POINTS = 3;

// ---------------------------------------------------------------------------
// Coefficient-of-variation (CV = stdev / mean) thresholds.
// CV is a unitless measure of relative dispersion. These named constants
// define the band boundaries used by both cvToScore and deriveSeverity.
// ---------------------------------------------------------------------------

/** CV at or below this = essentially flat prices, extremely stable (score ~95). */
const VERY_STABLE_CV = 0.05;

/** CV around this value = typical/moderate variation, sigmoid midpoint (score ~50). */
const MODERATE_CV = 0.15;

/** CV at or above this = severe volatility / unstable market (score ~5). */
const HIGH_VOLATILITY_CV = 0.40;

/**
 * Legacy grouped object kept so existing references (cvToScore, deriveSeverity)
 * don't need shotgun edits. Values are sourced from the named constants above
 * so there is a single source of truth.
 */
const CV_THRESHOLDS = {
  excellent: VERY_STABLE_CV,
  moderate: MODERATE_CV,
  high: HIGH_VOLATILITY_CV,
};

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * يحسب المتوسط الحسابي
 */
function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/**
 * يحسب الانحراف المعياري (Population SD)
 */
function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const variance =
    values.reduce((sum, v) => sum + (v - avg) * (v - avg), 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * يحول معامل الاختلاف الى درجة (0-100) — علاقة عكسية
 *
 * يستخدم تحويل لوجستي عكسي لتوزيع الدرجات بسلاسة
 * CV=0 → 100, CV=0.05 → ~90, CV=0.15 → ~50, CV=0.40 → ~10
 */
function cvToScore(cv: number): number {
  // Sigmoid-like inverse mapping
  // score = 100 / (1 + e^(k*(cv - midpoint)))
  const k = 20; // steepness
  const midpoint = 0.15; // CV where score = 50
  const rawScore = 100 / (1 + Math.exp(k * (cv - midpoint)));
  return Math.max(0, Math.min(100, Math.round(rawScore)));
}

/**
 * يحدد مستوى الحدة بناء على التقلب (اعلى تقلب = حدة اعلى)
 */
function deriveSeverity(cv: number): SignalSeverity {
  if (cv >= CV_THRESHOLDS.high) return 'critical';
  if (cv >= CV_THRESHOLDS.moderate) return 'high';
  if (cv >= CV_THRESHOLDS.excellent) return 'medium';
  return 'low';
}

/**
 * ينشئ وصفا عربيا لنتيجة التقلب
 */
function buildDescription(
  score: number,
  cv: number,
  priceRangePercent: number
): string {
  const stability =
    score >= 80 ? 'مستقرة جدا' :
    score >= 60 ? 'مستقرة' :
    score >= 40 ? 'متوسطة الاستقرار' :
    score >= 20 ? 'متقلبة' : 'متقلبة جدا';

  return `اسعار ${stability} — معامل الاختلاف ${(cv * 100).toFixed(1)}% ونطاق سعري ${priceRangePercent.toFixed(1)}%`;
}

// ============================================================================
// الحساب الرئيسي — Main Calculation
// ============================================================================

/**
 * يحسب اشارة التقلب — العلاقة عكسية (تقلب اعلى = درجة اقل)
 *
 * المنهجية:
 * 1. حساب معامل الاختلاف (CV = SD / Mean)
 * 2. حساب نطاق السعر نسبيا
 * 3. تحويل CV الى درجة عكسية (0-100)
 *
 * @param input - اسعار الفترة والمقارنة
 * @returns نتيجة التقلب مع التفاصيل
 */
export function calculateVolatility(input: VolatilityInput): VolatilityResult {
  const { prices, benchmarkPrices } = input;

  // --- التحقق من كفاية البيانات ---
  if (prices.length < MIN_DATA_POINTS) {
    return {
      score: 50,
      coefficientOfVariation: 0,
      priceRange: 0,
      priceRangePercent: 0,
      standardDeviation: 0,
      confidence: 0,
      severity: 'low',
      descriptionAr: 'بيانات غير كافية لحساب التقلب',
    };
  }

  // --- تصفية القيم الصفرية والسالبة ---
  const validPrices = prices.filter((p) => p > 0);
  if (validPrices.length < MIN_DATA_POINTS) {
    return {
      score: 50,
      coefficientOfVariation: 0,
      priceRange: 0,
      priceRangePercent: 0,
      standardDeviation: 0,
      confidence: 0,
      severity: 'low',
      descriptionAr: 'بيانات صالحة غير كافية لحساب التقلب',
    };
  }

  // --- حساب المقاييس ---
  const avg = mean(validPrices);
  const sd = standardDeviation(validPrices);
  const cv = avg > 0 ? sd / avg : 0;

  const minPrice = Math.min(...validPrices);
  const maxPrice = Math.max(...validPrices);
  const priceRange = maxPrice - minPrice;
  const priceRangePercent = avg > 0 ? (priceRange / avg) * 100 : 0;

  // --- الدرجة الاساسية من CV ---
  let score = cvToScore(cv);

  // --- تعديل اختياري بمقارنة المعيار ---
  if (benchmarkPrices && benchmarkPrices.length >= MIN_DATA_POINTS) {
    const benchmarkValid = benchmarkPrices.filter((p) => p > 0);
    if (benchmarkValid.length >= MIN_DATA_POINTS) {
      const benchmarkAvg = mean(benchmarkValid);
      const benchmarkSd = standardDeviation(benchmarkValid);
      const benchmarkCv = benchmarkAvg > 0 ? benchmarkSd / benchmarkAvg : 0;

      // اذا كانت المنطقة اقل تقلبا من المعيار، مكافأة
      // اذا كانت اكثر تقلبا، عقوبة
      if (benchmarkCv > 0) {
        const relativeCV = cv / benchmarkCv;
        // relativeCV < 1 = اقل تقلبا = مكافأة
        // relativeCV > 1 = اكثر تقلبا = عقوبة
        const adjustment = (1 - relativeCV) * 10;
        score = Math.max(0, Math.min(100, Math.round(score + adjustment)));
      }
    }
  }

  // --- مستوى الثقة ---
  const confidence =
    Math.round(Math.min(1, validPrices.length / 20) * 100) / 100;

  const severity = deriveSeverity(cv);
  const descriptionAr = buildDescription(score, cv, priceRangePercent);

  return {
    score,
    coefficientOfVariation: Math.round(cv * 10000) / 10000,
    priceRange: Math.round(priceRange * 100) / 100,
    priceRangePercent: Math.round(priceRangePercent * 100) / 100,
    standardDeviation: Math.round(sd * 100) / 100,
    confidence,
    severity,
    descriptionAr,
  };
}
