/**
 * Basira AI - Pricing Signal
 * اشارة التسعير — قياس حركة الاسعار (الوسيط والمتوسط)
 *
 * المدخلات: تاريخ الاسعار، الاسعار المقارنة
 * المخرجات: { medianScore: 0-100, avgScore: 0-100 }
 */

import type { SignalSeverity } from '@/types/database';

// ============================================================================
// الانواع — Types
// ============================================================================

/** نقطة سعرية مع معلومات اضافية */
export interface PriceDataPoint {
  /** التاريخ */
  date: string;
  /** سعر المتر المربع */
  pricePerSqm: number;
  /** المساحة بالمتر المربع (اختياري — للترجيح) */
  areaSqm?: number;
}

/** مدخلات حساب التسعير */
export interface PricingInput {
  /** تاريخ الاسعار مرتب زمنيا (الاقدم اولا) */
  priceHistory: PriceDataPoint[];
  /** اسعار مقارنة من مناطق مشابهة */
  comparablePrices?: number[];
  /** الفترة الزمنية بالايام */
  periodDays?: number;
}

/** نتيجة مكون تسعير واحد */
export interface PricingComponentResult {
  /** الدرجة (0-100) */
  score: number;
  /** نسبة التغير (%) */
  changePercent: number;
  /** تسارع السعر */
  acceleration: number;
  /** مستوى الحدة */
  severity: SignalSeverity;
  /** وصف بالعربية */
  descriptionAr: string;
}

/** مخرجات حساب التسعير */
export interface PricingResult {
  /** درجة حركة الوسيط (0-100) */
  medianScore: number;
  /** درجة حركة المتوسط (0-100) */
  avgScore: number;
  /** تفاصيل مكون الوسيط */
  median: PricingComponentResult;
  /** تفاصيل مكون المتوسط */
  avg: PricingComponentResult;
  /** مستوى الثقة (0-1) */
  confidence: number;
}

// ============================================================================
// ثوابت — Constants
// ============================================================================

/** الحد الادنى لنقاط البيانات المطلوبة */
const MIN_DATA_POINTS = 3;

/** الفترة الافتراضية بالايام */
const DEFAULT_PERIOD_DAYS = 90;

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * يحسب الوسيط لمصفوفة ارقام
 */
function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * يحسب المتوسط لمصفوفة ارقام
 */
function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/**
 * يقسم مصفوفة الى نصفين
 */
function splitHalves<T>(arr: T[]): { first: T[]; second: T[] } {
  const mid = Math.floor(arr.length / 2);
  return {
    first: arr.slice(0, mid),
    second: arr.slice(mid),
  };
}

/**
 * يرشح نقاط السعر حسب الفترة الزمنية
 */
function filterByPeriod(
  points: PriceDataPoint[],
  periodDays: number
): PriceDataPoint[] {
  if (points.length === 0) return [];
  const latestDate = new Date(points[points.length - 1].date).getTime();
  const cutoff = latestDate - periodDays * 24 * 60 * 60 * 1000;
  return points.filter((p) => new Date(p.date).getTime() >= cutoff);
}

/**
 * يحسب نسبة التغير بين قيمتين
 */
function percentChange(from: number, to: number): number {
  if (from === 0) return 0;
  return ((to - from) / from) * 100;
}

/**
 * يحول نسبة تغير الى درجة 0-100
 *
 * النسب الموجبة تعني حركة سعرية ايجابية (درجة اعلى)
 * النطاق: -20% الى +20% يُعيّر الى 0-100
 */
function changeToScore(changePercent: number): number {
  const clamped = Math.max(-20, Math.min(20, changePercent));
  return Math.round(((clamped + 20) / 40) * 100);
}

/**
 * يحدد مستوى الحدة بناء على نسبة التغير
 */
function deriveSeverity(changePercent: number): SignalSeverity {
  const absChange = Math.abs(changePercent);
  if (absChange >= 15) return 'critical';
  if (absChange >= 10) return 'high';
  if (absChange >= 5) return 'medium';
  return 'low';
}

/**
 * ينشئ وصفا عربيا لمكون التسعير
 */
function buildComponentDescription(
  label: string,
  changePercent: number,
  acceleration: number
): string {
  const direction = changePercent >= 0 ? 'ارتفاع' : 'انخفاض';
  const magnitude =
    Math.abs(changePercent) >= 10 ? 'حاد' :
    Math.abs(changePercent) >= 5 ? 'ملحوظ' :
    Math.abs(changePercent) >= 2 ? 'طفيف' : 'محدود';

  const accelText =
    acceleration > 2 ? 'متسارع' :
    acceleration < -2 ? 'متباطئ' : 'مستقر';

  return `${direction} ${magnitude} في ${label} بنسبة ${Math.abs(changePercent).toFixed(1)}% (${accelText})`;
}

// ============================================================================
// الحساب الرئيسي — Main Calculation
// ============================================================================

/**
 * يحسب اشارة التسعير (الوسيط والمتوسط) من تاريخ الاسعار
 *
 * المنهجية:
 * 1. تقسيم الفترة الى نصفين (مبكر ومتأخر)
 * 2. حساب الوسيط والمتوسط لكل نصف
 * 3. حساب نسبة التغير بين النصفين
 * 4. حساب التسارع (تقسيم فرعي اضافي)
 * 5. تحويل النسب الى درجات 0-100
 *
 * @param input - بيانات الاسعار والمقارنة
 * @returns نتيجة التسعير (وسيط ومتوسط)
 */
export function calculatePricing(input: PricingInput): PricingResult {
  const {
    priceHistory,
    periodDays = DEFAULT_PERIOD_DAYS,
  } = input;

  // --- التحقق من كفاية البيانات ---
  if (priceHistory.length < MIN_DATA_POINTS) {
    const neutralComponent: PricingComponentResult = {
      score: 50,
      changePercent: 0,
      acceleration: 0,
      severity: 'low',
      descriptionAr: 'بيانات غير كافية لحساب حركة الاسعار',
    };
    return {
      medianScore: 50,
      avgScore: 50,
      median: neutralComponent,
      avg: neutralComponent,
      confidence: 0,
    };
  }

  // --- ترتيب وتصفية حسب الفترة ---
  const sorted = [...priceHistory].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const filtered = filterByPeriod(sorted, periodDays);
  const data = filtered.length >= MIN_DATA_POINTS ? filtered : sorted;
  const prices = data.map((p) => p.pricePerSqm);

  // --- تقسيم الى نصفين ---
  const { first: firstHalf, second: secondHalf } = splitHalves(prices);

  // --- حساب مكون الوسيط ---
  const firstMedian = median(firstHalf);
  const secondMedian = median(secondHalf);
  const medianChange = percentChange(firstMedian, secondMedian);

  // تسارع الوسيط (تقسيم النصف الثاني)
  let medianAcceleration = 0;
  if (secondHalf.length >= 4) {
    const { first: q3, second: q4 } = splitHalves(secondHalf);
    const q3Median = median(q3);
    const q4Median = median(q4);
    const q3Change = percentChange(firstMedian, q3Median);
    const q4Change = percentChange(firstMedian, q4Median);
    medianAcceleration = q4Change - q3Change;
  }

  const medianResult: PricingComponentResult = {
    score: changeToScore(medianChange),
    changePercent: Math.round(medianChange * 100) / 100,
    acceleration: Math.round(medianAcceleration * 100) / 100,
    severity: deriveSeverity(medianChange),
    descriptionAr: buildComponentDescription('الوسيط', medianChange, medianAcceleration),
  };

  // --- حساب مكون المتوسط ---
  const firstMean = mean(firstHalf);
  const secondMean = mean(secondHalf);
  const avgChange = percentChange(firstMean, secondMean);

  // تسارع المتوسط
  let avgAcceleration = 0;
  if (secondHalf.length >= 4) {
    const { first: q3, second: q4 } = splitHalves(secondHalf);
    const q3Mean = mean(q3);
    const q4Mean = mean(q4);
    const q3Change = percentChange(firstMean, q3Mean);
    const q4Change = percentChange(firstMean, q4Mean);
    avgAcceleration = q4Change - q3Change;
  }

  const avgResult: PricingComponentResult = {
    score: changeToScore(avgChange),
    changePercent: Math.round(avgChange * 100) / 100,
    acceleration: Math.round(avgAcceleration * 100) / 100,
    severity: deriveSeverity(avgChange),
    descriptionAr: buildComponentDescription('المتوسط', avgChange, avgAcceleration),
  };

  // --- مستوى الثقة ---
  // Both sub-confidences are in [0, 1]. Weighted sum stays in [0, 1].
  const dataConfidence = Math.min(1, data.length / 20);
  const spreadConfidence =
    firstHalf.length >= 2 && secondHalf.length >= 2 ? 1 : 0.6;
  const rawConfidence = dataConfidence * 0.6 + spreadConfidence * 0.4;
  const confidence = Math.max(0, Math.min(1, Math.round(rawConfidence * 100) / 100));

  return {
    medianScore: medianResult.score,
    avgScore: avgResult.score,
    median: medianResult,
    avg: avgResult,
    confidence,
  };
}
