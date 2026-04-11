/**
 * Basira AI - Momentum Signal
 * اشارة الزخم — قياس قوة واتجاه حركة السوق
 *
 * المدخلات: تاريخ الاسعار عبر الزمن
 * المخرجات: درجة 0-100 (اعلى = زخم ايجابي اقوى)
 */

import type { SignalSeverity } from '@/types/database';

// ============================================================================
// الانواع — Types
// ============================================================================

/** نقطة سعرية عبر الزمن */
export interface PricePoint {
  /** التاريخ (ISO string او timestamp) */
  date: string;
  /** السعر (اجمالي او لكل متر مربع) */
  price: number;
}

/** مدخلات حساب الزخم */
export interface MomentumInput {
  /** تاريخ الاسعار مرتب زمنيا (الاقدم اولا) */
  priceHistory: PricePoint[];
  /** الفترة القصيرة بالايام (افتراضي: 30) */
  shortPeriodDays?: number;
  /** الفترة الطويلة بالايام (افتراضي: 90) */
  longPeriodDays?: number;
}

/** مخرجات حساب الزخم */
export interface MomentumResult {
  /** الدرجة المُعيّرة (0-100) */
  score: number;
  /** معدل التغير (%) */
  rateOfChange: number;
  /** التسارع — الفرق بين الزخم القصير والطويل */
  acceleration: number;
  /** قوة الاتجاه (0-1) */
  trendStrength: number;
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

/** الفترة القصيرة الافتراضية */
const DEFAULT_SHORT_PERIOD = 30;

/** الفترة الطويلة الافتراضية */
const DEFAULT_LONG_PERIOD = 90;

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * يحسب الانحدار الخطي البسيط (Ordinary Least Squares)
 * يعيد الميل والقيمة R-squared
 */
function linearRegression(points: { x: number; y: number }[]): {
  slope: number;
  rSquared: number;
} {
  const n = points.length;
  if (n < 2) return { slope: 0, rSquared: 0 };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  let sumY2 = 0;

  for (const { x, y } of points) {
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
    sumY2 += y * y;
  }

  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) return { slope: 0, rSquared: 0 };

  const slope = (n * sumXY - sumX * sumY) / denominator;

  // R-squared
  const yMean = sumY / n;
  const ssTot = sumY2 - n * yMean * yMean;
  if (ssTot === 0) return { slope: 0, rSquared: 1 };

  const intercept = (sumY - slope * sumX) / n;
  let ssRes = 0;
  for (const { x, y } of points) {
    const predicted = slope * x + intercept;
    ssRes += (y - predicted) * (y - predicted);
  }

  const rSquared = Math.max(0, Math.min(1, 1 - ssRes / ssTot));

  return { slope, rSquared };
}

/**
 * يرشح نقاط السعر حسب الفترة الزمنية
 */
function filterByPeriod(points: PricePoint[], periodDays: number): PricePoint[] {
  if (points.length === 0) return [];
  const latestDate = new Date(points[points.length - 1].date).getTime();
  const cutoff = latestDate - periodDays * 24 * 60 * 60 * 1000;
  return points.filter((p) => new Date(p.date).getTime() >= cutoff);
}

/**
 * يحسب معدل التغير بين بداية ونهاية الفترة
 */
function calculateRateOfChange(prices: number[]): number {
  if (prices.length < 2) return 0;
  const first = prices[0];
  const last = prices[prices.length - 1];
  if (first === 0) return 0;
  return ((last - first) / first) * 100;
}

/**
 * يحدد مستوى الحدة بناء على الدرجة
 */
function deriveSeverity(score: number): SignalSeverity {
  if (score >= 80) return 'critical';
  if (score >= 60) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

/**
 * ينشئ وصفا عربيا لنتيجة الزخم
 */
function buildDescription(
  score: number,
  rateOfChange: number,
  acceleration: number
): string {
  const direction = rateOfChange >= 0 ? 'ايجابي' : 'سلبي';
  const strength =
    score >= 80 ? 'قوي جدا' :
    score >= 60 ? 'قوي' :
    score >= 40 ? 'متوسط' :
    score >= 20 ? 'ضعيف' : 'ضعيف جدا';

  const accelText =
    acceleration > 5 ? 'مع تسارع ملحوظ' :
    acceleration > 0 ? 'مع تسارع طفيف' :
    acceleration < -5 ? 'مع تباطؤ ملحوظ' :
    acceleration < 0 ? 'مع تباطؤ طفيف' : 'بدون تغير في التسارع';

  return `زخم ${direction} ${strength} (${rateOfChange >= 0 ? '+' : ''}${rateOfChange.toFixed(1)}%) ${accelText}`;
}

// ============================================================================
// الحساب الرئيسي — Main Calculation
// ============================================================================

/**
 * يحسب اشارة الزخم من تاريخ الاسعار
 *
 * المنهجية:
 * 1. حساب معدل التغير (ROC) للفترة الطويلة
 * 2. حساب التسارع (الفرق بين ROC القصير والطويل)
 * 3. حساب قوة الاتجاه باستخدام R-squared من الانحدار الخطي
 * 4. دمج المكونات الثلاثة في درجة نهائية 0-100
 *
 * @param input - بيانات الاسعار وفترات الحساب
 * @returns نتيجة الزخم مع التفاصيل
 */
export function calculateMomentum(input: MomentumInput): MomentumResult {
  const {
    priceHistory,
    shortPeriodDays = DEFAULT_SHORT_PERIOD,
    longPeriodDays = DEFAULT_LONG_PERIOD,
  } = input;

  // --- التحقق من كفاية البيانات ---
  if (priceHistory.length < MIN_DATA_POINTS) {
    return {
      score: 50, // neutral when insufficient data
      rateOfChange: 0,
      acceleration: 0,
      trendStrength: 0,
      confidence: 0,
      severity: 'low',
      descriptionAr: 'بيانات غير كافية لحساب الزخم',
    };
  }

  // --- ترتيب الاسعار زمنيا ---
  const sorted = [...priceHistory].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // --- حساب معدل التغير للفترة الطويلة ---
  const longPeriodPrices = filterByPeriod(sorted, longPeriodDays);
  const longROC = calculateRateOfChange(longPeriodPrices.map((p) => p.price));

  // --- حساب معدل التغير للفترة القصيرة ---
  const shortPeriodPrices = filterByPeriod(sorted, shortPeriodDays);
  const shortROC = calculateRateOfChange(shortPeriodPrices.map((p) => p.price));

  // --- التسارع = الفرق بين الزخم القصير والطويل ---
  const acceleration = shortROC - longROC;

  // --- قوة الاتجاه عبر الانحدار الخطي ---
  const baseTime = new Date(sorted[0].date).getTime();
  const regressionPoints = sorted.map((p) => ({
    x: (new Date(p.date).getTime() - baseTime) / (24 * 60 * 60 * 1000),
    y: p.price,
  }));
  const { slope, rSquared: trendStrength } = linearRegression(regressionPoints);

  // --- حساب مكونات الدرجة ---

  // 1. مكون معدل التغير (0-100)
  //    ROC في نطاق [-30%, +30%] يُعيّر الى [0, 100]
  const rocClamped = Math.max(-30, Math.min(30, longROC));
  const rocComponent = ((rocClamped + 30) / 60) * 100;

  // 2. مكون التسارع (0-100)
  //    تسارع في نطاق [-20, +20] يُعيّر الى [0, 100]
  const accelClamped = Math.max(-20, Math.min(20, acceleration));
  const accelComponent = ((accelClamped + 20) / 40) * 100;

  // 3. مكون قوة الاتجاه (0-100)
  //    يُعدّل حسب اتجاه الميل (موجب = ايجابي)
  const slopeDirection = slope >= 0 ? 1 : -1;
  const trendComponent = trendStrength * 100 * (slopeDirection === 1 ? 1 : 0.3);

  // --- الدرجة المركبة ---
  const rawScore = rocComponent * 0.45 + accelComponent * 0.25 + trendComponent * 0.30;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  // --- مستوى الثقة ---
  //    يعتمد على عدد نقاط البيانات وقوة الاتجاه
  const dataConfidence = Math.min(1, sorted.length / 30);
  const confidence = Math.round((dataConfidence * 0.5 + trendStrength * 0.5) * 100) / 100;

  const severity = deriveSeverity(score);
  const descriptionAr = buildDescription(score, longROC, acceleration);

  return {
    score,
    rateOfChange: Math.round(longROC * 100) / 100,
    acceleration: Math.round(acceleration * 100) / 100,
    trendStrength: Math.round(trendStrength * 100) / 100,
    confidence,
    severity,
    descriptionAr,
  };
}
