/**
 * Basira AI - Opportunity Signal
 * اشارة الفرصة — قياس فرص الاستثمار في المنطقة
 *
 * المدخلات: الزخم، القيمة النسبية، مرحلة السوق، امكانات النمو
 * المخرجات: درجة 0-100 (اعلى = فرصة افضل)
 */

import type { MarketPhase, SignalSeverity } from '@/types/database';

// ============================================================================
// الانواع — Types
// ============================================================================

/** مدخلات حساب الفرصة */
export interface OpportunityInput {
  /** درجة الزخم (0-100) */
  momentumScore: number;
  /** درجة القيمة النسبية (0-100) — اعلى = اكثر بخسا */
  relativeValueScore: number;
  /** مرحلة السوق الحالية (اختياري) */
  marketPhase?: MarketPhase;
  /** نسبة النمو السنوية المتوقعة (%) */
  growthRatePercent?: number;
  /** متوسط سعر المتر المربع في المنطقة */
  avgPricePerSqm?: number;
  /** متوسط سعر المتر المربع في المناطق المشابهة */
  benchmarkPricePerSqm?: number;
  /** درجة السيولة (0-100) — اختياري */
  liquidityScore?: number;
  /** درجة التقلب (0-100 — اعلى = استقرار اعلى) — اختياري */
  volatilityScore?: number;
}

/** مكون فرصة فردي */
export interface OpportunityFactor {
  /** اسم المكون */
  name: string;
  /** اسم المكون بالعربية */
  nameAr: string;
  /** درجة المكون (0-100) */
  score: number;
  /** الوزن النسبي */
  weight: number;
  /** وصف بالعربية */
  descriptionAr: string;
}

/** مخرجات حساب الفرصة */
export interface OpportunityResult {
  /** الدرجة المركبة (0-100) — اعلى = فرصة افضل */
  score: number;
  /** مكونات الفرصة */
  factors: OpportunityFactor[];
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

/** اوزان مكونات الفرصة الداخلية */
const OPPORTUNITY_FACTOR_WEIGHTS = {
  undervaluation: 0.30,
  growthTrajectory: 0.25,
  entryTiming: 0.25,
  marketConditions: 0.20,
};

/** مضاعفات الفرصة حسب مرحلة السوق */
const PHASE_OPPORTUNITY_SCORES: Record<MarketPhase, number> = {
  early_opportunity: 90,
  rising: 65,
  stable: 50,
  weak: 35,
  overheated: 15,
};

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * يحدد مستوى الحدة بناء على درجة الفرصة
 */
function deriveSeverity(score: number): SignalSeverity {
  if (score >= 80) return 'critical';
  if (score >= 60) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

/**
 * يحسب درجة انخفاض التقييم (undervaluation)
 *
 * يدمج القيمة النسبية مع فجوة السعر عن المعيار
 */
function calculateUndervaluation(
  relativeValueScore: number,
  avgPrice?: number,
  benchmarkPrice?: number
): { score: number; descriptionAr: string } {
  let score = relativeValueScore;

  // تعديل بناء على فجوة السعر الفعلية
  if (avgPrice !== undefined && benchmarkPrice !== undefined && benchmarkPrice > 0) {
    const priceGap = ((benchmarkPrice - avgPrice) / benchmarkPrice) * 100;
    // فجوة موجبة = المنطقة ارخص من المعيار = فرصة
    if (priceGap > 0) {
      const gapBonus = Math.min(20, priceGap * 0.5);
      score = Math.min(100, score + gapBonus);
    } else {
      const gapPenalty = Math.min(20, Math.abs(priceGap) * 0.3);
      score = Math.max(0, score - gapPenalty);
    }
  }

  score = Math.round(score);

  const level =
    score >= 70 ? 'كبير' :
    score >= 50 ? 'متوسط' :
    score >= 30 ? 'محدود' : 'معدوم';

  return {
    score,
    descriptionAr: `هامش تقييم منخفض ${level} (${score})`,
  };
}

/**
 * يحسب درجة مسار النمو
 *
 * يدمج الزخم مع معدل النمو المتوقع
 */
function calculateGrowthTrajectory(
  momentumScore: number,
  growthRatePercent?: number
): { score: number; descriptionAr: string } {
  let score = momentumScore;

  if (growthRatePercent !== undefined) {
    // معدل نمو 5%+ = مكافأة
    // معدل نمو سالب = عقوبة
    const growthComponent = Math.max(0, Math.min(100, (growthRatePercent + 5) * 8));
    score = Math.round(score * 0.6 + growthComponent * 0.4);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  const trajectory =
    score >= 70 ? 'صاعد' :
    score >= 50 ? 'متنامي' :
    score >= 30 ? 'بطيء' : 'متراجع';

  return {
    score,
    descriptionAr: `مسار نمو ${trajectory} (${score})`,
  };
}

/**
 * يحسب درجة توقيت الدخول
 *
 * يعتمد على مرحلة السوق وتوازن العوامل الاخرى
 */
function calculateEntryTiming(
  marketPhase?: MarketPhase,
  liquidityScore?: number,
  volatilityScore?: number
): { score: number; descriptionAr: string } {
  // الاساس: مرحلة السوق
  let score = marketPhase ? PHASE_OPPORTUNITY_SCORES[marketPhase] : 50;

  // تعديل: سيولة كافية تحسن التوقيت
  if (liquidityScore !== undefined) {
    if (liquidityScore >= 60) {
      score = Math.min(100, score + 10);
    } else if (liquidityScore < 30) {
      score = Math.max(0, score - 15);
    }
  }

  // تعديل: استقرار يحسن التوقيت
  if (volatilityScore !== undefined) {
    if (volatilityScore >= 60) {
      score = Math.min(100, score + 5);
    } else if (volatilityScore < 30) {
      score = Math.max(0, score - 10);
    }
  }

  score = Math.round(score);

  const timing =
    score >= 70 ? 'ممتاز' :
    score >= 50 ? 'جيد' :
    score >= 30 ? 'محايد' : 'غير مناسب';

  return {
    score,
    descriptionAr: `توقيت دخول ${timing} (${score})`,
  };
}

/**
 * يحسب درجة ظروف السوق العامة
 */
function calculateMarketConditions(
  liquidityScore?: number,
  volatilityScore?: number,
  momentumScore?: number
): { score: number; descriptionAr: string } {
  const scores: number[] = [];

  if (liquidityScore !== undefined) scores.push(liquidityScore);
  if (volatilityScore !== undefined) scores.push(volatilityScore);
  if (momentumScore !== undefined) scores.push(Math.min(80, momentumScore));

  const score =
    scores.length > 0
      ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length)
      : 50;

  const conditions =
    score >= 70 ? 'مواتية' :
    score >= 50 ? 'مقبولة' :
    score >= 30 ? 'صعبة' : 'غير مواتية';

  return {
    score,
    descriptionAr: `ظروف سوقية ${conditions} (${score})`,
  };
}

// ============================================================================
// الحساب الرئيسي — Main Calculation
// ============================================================================

/**
 * يحسب اشارة الفرصة الاستثمارية
 *
 * المنهجية:
 * 1. انخفاض التقييم (30%) — هل المنطقة مُسعّرة تحت قيمتها الحقيقية؟
 * 2. مسار النمو (25%) — هل الاتجاه صاعد؟
 * 3. توقيت الدخول (25%) — هل الان وقت مناسب للشراء؟
 * 4. ظروف السوق (20%) — هل البيئة العامة مواتية؟
 *
 * @param input - مؤشرات السوق الحالية
 * @returns تقييم الفرصة الاستثمارية
 */
export function calculateOpportunity(input: OpportunityInput): OpportunityResult {
  const {
    momentumScore,
    relativeValueScore,
    marketPhase,
    growthRatePercent,
    avgPricePerSqm,
    benchmarkPricePerSqm,
    liquidityScore,
    volatilityScore,
  } = input;

  const factors: OpportunityFactor[] = [];

  // --- 1. انخفاض التقييم ---
  const underval = calculateUndervaluation(
    relativeValueScore,
    avgPricePerSqm,
    benchmarkPricePerSqm
  );
  factors.push({
    name: 'undervaluation',
    nameAr: 'انخفاض التقييم',
    score: underval.score,
    weight: OPPORTUNITY_FACTOR_WEIGHTS.undervaluation,
    descriptionAr: underval.descriptionAr,
  });

  // --- 2. مسار النمو ---
  const growth = calculateGrowthTrajectory(momentumScore, growthRatePercent);
  factors.push({
    name: 'growthTrajectory',
    nameAr: 'مسار النمو',
    score: growth.score,
    weight: OPPORTUNITY_FACTOR_WEIGHTS.growthTrajectory,
    descriptionAr: growth.descriptionAr,
  });

  // --- 3. توقيت الدخول ---
  const timing = calculateEntryTiming(marketPhase, liquidityScore, volatilityScore);
  factors.push({
    name: 'entryTiming',
    nameAr: 'توقيت الدخول',
    score: timing.score,
    weight: OPPORTUNITY_FACTOR_WEIGHTS.entryTiming,
    descriptionAr: timing.descriptionAr,
  });

  // --- 4. ظروف السوق ---
  const conditions = calculateMarketConditions(
    liquidityScore,
    volatilityScore,
    momentumScore
  );
  factors.push({
    name: 'marketConditions',
    nameAr: 'ظروف السوق',
    score: conditions.score,
    weight: OPPORTUNITY_FACTOR_WEIGHTS.marketConditions,
    descriptionAr: conditions.descriptionAr,
  });

  // --- الدرجة المركبة ---
  const rawScore = factors.reduce(
    (sum, f) => sum + f.score * f.weight,
    0
  );
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  // --- مستوى الثقة ---
  let confidencePoints = 0.4; // الاساس
  if (marketPhase) confidencePoints += 0.15;
  if (growthRatePercent !== undefined) confidencePoints += 0.15;
  if (avgPricePerSqm !== undefined && benchmarkPricePerSqm !== undefined)
    confidencePoints += 0.15;
  if (liquidityScore !== undefined) confidencePoints += 0.1;
  if (volatilityScore !== undefined) confidencePoints += 0.05;
  const confidence = Math.min(1, Math.round(confidencePoints * 100) / 100);

  const severity = deriveSeverity(score);

  // --- الوصف العربي ---
  const level =
    score >= 80 ? 'استثنائية' :
    score >= 60 ? 'جيدة' :
    score >= 40 ? 'متوسطة' :
    score >= 20 ? 'محدودة' : 'ضعيفة';

  const topFactor = factors.reduce((max, f) =>
    f.score * f.weight > max.score * max.weight ? f : max
  );

  const descriptionAr = `فرصة استثمارية ${level} — الابرز: ${topFactor.nameAr}`;

  return {
    score,
    factors,
    confidence,
    severity,
    descriptionAr,
  };
}
