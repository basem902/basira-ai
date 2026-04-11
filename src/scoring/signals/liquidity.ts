/**
 * Basira AI - Liquidity Signal
 * اشارة السيولة — قياس سهولة البيع والشراء في السوق
 *
 * المدخلات: عدد الصفقات، الحجم، ايام العرض
 * المخرجات: درجة 0-100 (اعلى = سوق اكثر سيولة)
 */

import type { SignalSeverity } from '@/types/database';

// ============================================================================
// الانواع — Types
// ============================================================================

/** مدخلات حساب السيولة */
export interface LiquidityInput {
  /** عدد الصفقات في الفترة */
  transactionCount: number;
  /** اجمالي حجم الصفقات (بالريال) */
  totalVolume: number;
  /** متوسط ايام العرض قبل البيع */
  avgDaysOnMarket: number;
  /** متوسط عدد الصفقات للمناطق المشابهة */
  benchmarkTransactionCount: number;
  /** متوسط الحجم للمناطق المشابهة */
  benchmarkVolume: number;
  /** متوسط ايام العرض للمناطق المشابهة */
  benchmarkDaysOnMarket: number;
  /** الفترة الزمنية بالايام */
  periodDays: number;
}

/** مخرجات حساب السيولة */
export interface LiquidityResult {
  /** الدرجة المُعيّرة (0-100) */
  score: number;
  /** تكرار الصفقات (صفقات/شهر) */
  transactionFrequency: number;
  /** حجم الصفقات النسبي مقارنة بالمتوسط (نسبة) */
  relativeVolume: number;
  /** معدل الاستيعاب (1 / ايام العرض) */
  absorptionRate: number;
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

/** الحد الادنى لعدد الصفقات لحساب موثوق */
const MIN_TRANSACTIONS_FOR_CONFIDENCE = 5;

/** الحد الاقصى المتوقع لايام العرض (لتطبيع القيم المتطرفة) */
const MAX_EXPECTED_DAYS_ON_MARKET = 365;

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * يحدد مستوى الحدة بناء على الدرجة (عكسي — سيولة منخفضة = حدة عالية)
 */
function deriveSeverity(score: number): SignalSeverity {
  if (score <= 20) return 'critical';
  if (score <= 40) return 'high';
  if (score <= 60) return 'medium';
  return 'low';
}

/**
 * ينشئ وصفا عربيا لنتيجة السيولة
 */
function buildDescription(
  score: number,
  frequency: number,
  relativeVolume: number,
  absorptionRate: number
): string {
  const level =
    score >= 80 ? 'مرتفعة جدا' :
    score >= 60 ? 'مرتفعة' :
    score >= 40 ? 'متوسطة' :
    score >= 20 ? 'منخفضة' : 'منخفضة جدا';

  const volumeText =
    relativeVolume >= 1.5 ? 'حجم تداول اعلى بكثير من المتوسط' :
    relativeVolume >= 1.0 ? 'حجم تداول اعلى من المتوسط' :
    relativeVolume >= 0.7 ? 'حجم تداول قريب من المتوسط' :
    'حجم تداول اقل من المتوسط';

  return `سيولة ${level} بمعدل ${frequency.toFixed(1)} صفقة/شهر — ${volumeText}`;
}

// ============================================================================
// الحساب الرئيسي — Main Calculation
// ============================================================================

/**
 * يحسب اشارة السيولة
 *
 * المنهجية:
 * 1. تكرار الصفقات — عدد الصفقات مقارنة بالفترة الزمنية
 * 2. حجم التداول النسبي — حجم المنطقة مقارنة بالمعيار
 * 3. معدل الاستيعاب — سرعة بيع العقارات (عكس ايام العرض)
 *
 * الاوزان الداخلية:
 * - تكرار الصفقات: 40%
 * - الحجم النسبي: 30%
 * - معدل الاستيعاب: 30%
 *
 * @param input - بيانات السيولة والمعايير المقارنة
 * @returns نتيجة السيولة مع التفاصيل
 */
export function calculateLiquidity(input: LiquidityInput): LiquidityResult {
  const {
    transactionCount,
    totalVolume,
    avgDaysOnMarket,
    benchmarkTransactionCount,
    benchmarkVolume,
    benchmarkDaysOnMarket,
    periodDays,
  } = input;

  // --- التحقق من البيانات ---
  if (periodDays <= 0) {
    return {
      score: 0,
      transactionFrequency: 0,
      relativeVolume: 0,
      absorptionRate: 0,
      confidence: 0,
      severity: 'critical',
      descriptionAr: 'فترة زمنية غير صالحة',
    };
  }

  // --- 1. تكرار الصفقات (صفقات/شهر) ---
  const monthsInPeriod = periodDays / 30;
  const transactionFrequency =
    monthsInPeriod > 0 ? transactionCount / monthsInPeriod : 0;

  // التكرار النسبي مقارنة بالمعيار
  const benchmarkFrequency =
    monthsInPeriod > 0 && benchmarkTransactionCount > 0
      ? benchmarkTransactionCount / monthsInPeriod
      : 1;
  const relativeFrequency =
    benchmarkFrequency > 0 ? transactionFrequency / benchmarkFrequency : 0;

  // تحويل النسبة الى درجة (0-100)
  // النسبة 1.0 = 60 نقطة (المتوسط يعتبر جيدا)
  // النسبة 2.0+ = 100 نقطة
  const frequencyScore = Math.min(100, relativeFrequency * 60);

  // --- 2. الحجم النسبي ---
  const relativeVolume =
    benchmarkVolume > 0 ? totalVolume / benchmarkVolume : 0;

  // تحويل النسبة الى درجة (0-100)
  const volumeScore = Math.min(100, relativeVolume * 60);

  // --- 3. معدل الاستيعاب ---
  // ايام اقل = سيولة اعلى
  const clampedDays = Math.max(1, Math.min(MAX_EXPECTED_DAYS_ON_MARKET, avgDaysOnMarket));
  const benchmarkDays = Math.max(1, Math.min(MAX_EXPECTED_DAYS_ON_MARKET, benchmarkDaysOnMarket));

  // معدل الاستيعاب: نسبة ايام المعيار الى ايام المنطقة
  const absorptionRate = benchmarkDays / clampedDays;

  // تحويل الى درجة (0-100)
  // absorptionRate >= 2.0 = 100 (يباع بنصف الوقت)
  // absorptionRate = 1.0 = 60 (مساوي للمعيار)
  // absorptionRate <= 0.3 = ~0 (3x ابطأ)
  const absorptionScore = Math.min(100, Math.max(0, absorptionRate * 50));

  // --- الدرجة المركبة ---
  const rawScore =
    frequencyScore * 0.40 +
    volumeScore * 0.30 +
    absorptionScore * 0.30;

  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  // --- مستوى الثقة ---
  const dataConfidence = Math.min(
    1,
    transactionCount / MIN_TRANSACTIONS_FOR_CONFIDENCE
  );
  const benchmarkConfidence =
    benchmarkTransactionCount > 0 && benchmarkVolume > 0 ? 1 : 0.5;
  const confidence =
    Math.round(dataConfidence * 0.6 * benchmarkConfidence * 0.4 * 100) / 100 ||
    Math.round(dataConfidence * 0.7 * 100) / 100;

  const severity = deriveSeverity(score);
  const descriptionAr = buildDescription(
    score,
    transactionFrequency,
    relativeVolume,
    absorptionRate
  );

  return {
    score,
    transactionFrequency: Math.round(transactionFrequency * 100) / 100,
    relativeVolume: Math.round(relativeVolume * 100) / 100,
    absorptionRate: Math.round(absorptionRate * 100) / 100,
    confidence,
    severity,
    descriptionAr,
  };
}
