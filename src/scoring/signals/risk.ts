/**
 * Basira AI - Risk Signal
 * اشارة المخاطر — تقييم شامل لمخاطر المنطقة
 *
 * المدخلات: التقلب، السيولة، اتجاهات الاسعار، مرحلة السوق
 * المخرجات: درجة 0-100 (اعلى = مخاطر اعلى)
 */

import type { MarketPhase, SignalSeverity } from '@/types/database';

// ============================================================================
// الانواع — Types
// ============================================================================

/** مدخلات حساب المخاطر */
export interface RiskInput {
  /** درجة التقلب (0-100 — اعلى = اكثر استقرارا) */
  volatilityScore: number;
  /** درجة السيولة (0-100 — اعلى = اكثر سيولة) */
  liquidityScore: number;
  /** نسبة تغير الاسعار (%) — سالب = انخفاض */
  priceChangePercent: number;
  /** مرحلة السوق الحالية (اختياري) */
  marketPhase?: MarketPhase;
  /** معامل الاختلاف للاسعار (اختياري) */
  coefficientOfVariation?: number;
  /** عدد الصفقات في الفترة (اختياري) */
  transactionCount?: number;
  /** ايام متوسطة في العرض (اختياري) */
  avgDaysOnMarket?: number;
}

/** عامل خطر فردي */
export interface RiskFactor {
  /** اسم العامل */
  name: string;
  /** اسم العامل بالعربية */
  nameAr: string;
  /** درجة المخاطر لهذا العامل (0-100) */
  score: number;
  /** الوزن النسبي لهذا العامل */
  weight: number;
  /** وصف بالعربية */
  descriptionAr: string;
}

/** مخرجات حساب المخاطر */
export interface RiskResult {
  /** الدرجة المركبة (0-100) — اعلى = مخاطر اعلى */
  score: number;
  /** عوامل المخاطر المكونة */
  factors: RiskFactor[];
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

/** اوزان عوامل المخاطر الداخلية */
const RISK_FACTOR_WEIGHTS = {
  volatility: 0.30,
  liquidity: 0.25,
  priceTrend: 0.20,
  marketPhase: 0.15,
  dataQuality: 0.10,
};

/** مضاعفات المخاطر حسب مرحلة السوق */
const PHASE_RISK_SCORES: Record<MarketPhase, number> = {
  overheated: 85,
  weak: 70,
  early_opportunity: 45,
  rising: 30,
  stable: 20,
};

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * يحدد مستوى الحدة بناء على درجة المخاطر
 */
function deriveSeverity(score: number): SignalSeverity {
  if (score >= 80) return 'critical';
  if (score >= 60) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

/**
 * يحول درجة الاستقرار الى درجة مخاطر (عكسي)
 */
function invertScore(stabilityScore: number): number {
  return 100 - stabilityScore;
}

/**
 * يحسب مخاطر اتجاه السعر
 *
 * انخفاض حاد = مخاطر عالية
 * ارتفاع حاد = مخاطر متوسطة (فقاعة محتملة)
 * استقرار = مخاطر منخفضة
 */
function priceTrendRisk(changePercent: number): number {
  const absChange = Math.abs(changePercent);

  if (changePercent < -10) {
    // انخفاض حاد — مخاطر عالية جدا
    return Math.min(100, 70 + absChange);
  }
  if (changePercent < -5) {
    // انخفاض ملحوظ
    return 50 + absChange * 2;
  }
  if (changePercent < 0) {
    // انخفاض طفيف
    return 30 + absChange * 3;
  }
  if (changePercent > 20) {
    // ارتفاع حاد جدا — خطر فقاعة
    return Math.min(90, 50 + (changePercent - 20) * 2);
  }
  if (changePercent > 10) {
    // ارتفاع قوي — تحذير
    return 30 + (changePercent - 10);
  }
  // ارتفاع معتدل او استقرار
  return Math.max(5, 20 - changePercent);
}

/**
 * يحسب مخاطر جودة البيانات
 *
 * بيانات قليلة = عدم يقين = مخاطر اعلى
 */
function dataQualityRisk(transactionCount?: number): number {
  if (transactionCount === undefined) return 50;
  if (transactionCount >= 30) return 10;
  if (transactionCount >= 15) return 25;
  if (transactionCount >= 5) return 45;
  return 75;
}

/**
 * ينشئ وصف عامل مخاطر بالعربية
 */
function factorDescription(name: string, score: number): string {
  const level =
    score >= 70 ? 'مرتفع' :
    score >= 40 ? 'متوسط' : 'منخفض';
  return `مستوى ${name}: ${level} (${score})`;
}

// ============================================================================
// الحساب الرئيسي — Main Calculation
// ============================================================================

/**
 * يحسب اشارة المخاطر المركبة
 *
 * المنهجية:
 * 1. عكس درجة التقلب (اقل استقرار = مخاطر اعلى)
 * 2. عكس درجة السيولة (اقل سيولة = مخاطر اعلى)
 * 3. تحليل اتجاه الاسعار (انخفاض حاد او فقاعة = مخاطر)
 * 4. تقييم مرحلة السوق (محموم/ضعيف = مخاطر)
 * 5. جودة البيانات (بيانات قليلة = عدم يقين = مخاطر)
 *
 * @param input - مؤشرات السوق الحالية
 * @returns تقييم المخاطر المركب
 */
export function calculateRisk(input: RiskInput): RiskResult {
  const {
    volatilityScore,
    liquidityScore,
    priceChangePercent,
    marketPhase,
    transactionCount,
  } = input;

  const factors: RiskFactor[] = [];

  // --- 1. مخاطر التقلب ---
  const volatilityRisk = invertScore(volatilityScore);
  factors.push({
    name: 'volatility',
    nameAr: 'التقلب',
    score: Math.round(volatilityRisk),
    weight: RISK_FACTOR_WEIGHTS.volatility,
    descriptionAr: factorDescription('تقلب الاسعار', Math.round(volatilityRisk)),
  });

  // --- 2. مخاطر السيولة ---
  const liquidityRisk = invertScore(liquidityScore);
  factors.push({
    name: 'liquidity',
    nameAr: 'السيولة',
    score: Math.round(liquidityRisk),
    weight: RISK_FACTOR_WEIGHTS.liquidity,
    descriptionAr: factorDescription('شح السيولة', Math.round(liquidityRisk)),
  });

  // --- 3. مخاطر اتجاه الاسعار ---
  const trendRisk = priceTrendRisk(priceChangePercent);
  factors.push({
    name: 'priceTrend',
    nameAr: 'اتجاه الاسعار',
    score: Math.round(trendRisk),
    weight: RISK_FACTOR_WEIGHTS.priceTrend,
    descriptionAr: factorDescription('اتجاه الاسعار', Math.round(trendRisk)),
  });

  // --- 4. مخاطر مرحلة السوق ---
  const phaseRisk = marketPhase ? PHASE_RISK_SCORES[marketPhase] : 50;
  factors.push({
    name: 'marketPhase',
    nameAr: 'مرحلة السوق',
    score: phaseRisk,
    weight: RISK_FACTOR_WEIGHTS.marketPhase,
    descriptionAr: factorDescription('مرحلة السوق', phaseRisk),
  });

  // --- 5. مخاطر جودة البيانات ---
  const dataRisk = dataQualityRisk(transactionCount);
  factors.push({
    name: 'dataQuality',
    nameAr: 'جودة البيانات',
    score: dataRisk,
    weight: RISK_FACTOR_WEIGHTS.dataQuality,
    descriptionAr: factorDescription('جودة البيانات', dataRisk),
  });

  // --- الدرجة المركبة ---
  const rawScore = factors.reduce(
    (sum, f) => sum + f.score * f.weight,
    0
  );
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  // --- مستوى الثقة ---
  // يعتمد على توفر البيانات الاختيارية
  let confidencePoints = 0.5; // الحد الادنى — المدخلات الاساسية متوفرة
  if (marketPhase) confidencePoints += 0.2;
  if (transactionCount !== undefined) confidencePoints += 0.15;
  if (input.coefficientOfVariation !== undefined) confidencePoints += 0.15;
  const confidence = Math.min(1, Math.round(confidencePoints * 100) / 100);

  const severity = deriveSeverity(score);

  // --- الوصف العربي ---
  const riskLevel =
    score >= 80 ? 'حرجة' :
    score >= 60 ? 'مرتفعة' :
    score >= 40 ? 'متوسطة' :
    score >= 20 ? 'منخفضة' : 'منخفضة جدا';

  const topFactor = factors.reduce((max, f) =>
    f.score * f.weight > max.score * max.weight ? f : max
  );

  const descriptionAr = `مخاطر ${riskLevel} — العامل الاعلى: ${topFactor.nameAr} (${topFactor.score})`;

  return {
    score,
    factors,
    confidence,
    severity,
    descriptionAr,
  };
}
