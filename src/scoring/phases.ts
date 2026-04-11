/**
 * Basira AI - Market Phase Inference
 * استنتاج مرحلة السوق — تصنيف المنطقة حسب مؤشرات السوق
 *
 * المراحل الخمس (من خطة التنفيذ):
 * - صاعد (rising): الزخم > 70 والكلي > 60
 * - مستقر (stable): الزخم 40-60 والتقلب < 40
 * - محموم (overheated): الزخم > 80 والتقلب > 70
 * - ضعيف (weak): الزخم < 30 والسيولة < 40
 * - فرصة مبكرة (early_opportunity): الزخم 50-70 والكلي < 50 والقيمة النسبية > 60
 */

import type { MarketPhase } from '@/types/database';
import type { MarketPhaseCondition } from '@/types/scoring';
import { DEFAULT_PHASE_CONDITIONS, MARKET_PHASE_LABELS } from '@/types/scoring';

// ============================================================================
// الانواع — Types
// ============================================================================

/** مدخلات استنتاج مرحلة السوق */
export interface PhaseInferenceInput {
  /** درجة الزخم (0-100) */
  momentumScore: number;
  /** الدرجة الكلية (0-100) */
  overallScore: number;
  /** درجة التقلب (0-100) — اعلى = اكثر استقرارا (عكسي) */
  volatilityScore: number;
  /** درجة السيولة (0-100) */
  liquidityScore: number;
  /** درجة القيمة النسبية (0-100) */
  relativeValueScore: number;
}

/** نتيجة استنتاج مرحلة السوق */
export interface PhaseInferenceResult {
  /** المرحلة المُستنتجة */
  phase: MarketPhase;
  /** مستوى الثقة في التصنيف (0-1) */
  confidence: number;
  /** اسم المرحلة بالعربية */
  labelAr: string;
  /** الشروط التي تحققت */
  matchedConditions: string[];
  /** المراحل البديلة مع درجات التوافق */
  alternatives: PhaseCandidate[];
}

/** مرشح مرحلة مع درجة التوافق */
export interface PhaseCandidate {
  /** المرحلة */
  phase: MarketPhase;
  /** درجة التوافق (0-1) */
  matchScore: number;
  /** اسم المرحلة بالعربية */
  labelAr: string;
}

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * يتحقق من تطابق شرط واحد مع المدخلات
 *
 * يعيد درجة التوافق (0-1) بدلا من true/false
 * للسماح بتصنيف تدريجي عند عدم تطابق اي شرط تماما
 */
function evaluateCondition(
  condition: MarketPhaseCondition,
  input: PhaseInferenceInput
): { matches: boolean; score: number; matched: string[] } {
  const checks: { passes: boolean; proximity: number; label: string }[] = [];

  // --- التحقق من شروط الزخم ---
  if (condition.momentum_min !== undefined) {
    const passes = input.momentumScore >= condition.momentum_min;
    // proximity: how far within or outside the threshold
    const proximity = passes
      ? Math.min(1, (input.momentumScore - condition.momentum_min) / 30 + 0.5)
      : Math.max(0, 1 - (condition.momentum_min - input.momentumScore) / 30);
    checks.push({ passes, proximity, label: `الزخم >= ${condition.momentum_min}` });
  }

  if (condition.momentum_max !== undefined) {
    const passes = input.momentumScore <= condition.momentum_max;
    const proximity = passes
      ? Math.min(1, (condition.momentum_max - input.momentumScore) / 30 + 0.5)
      : Math.max(0, 1 - (input.momentumScore - condition.momentum_max) / 30);
    checks.push({ passes, proximity, label: `الزخم <= ${condition.momentum_max}` });
  }

  // --- التحقق من شروط الدرجة الكلية ---
  if (condition.overall_min !== undefined) {
    const passes = input.overallScore >= condition.overall_min;
    const proximity = passes
      ? Math.min(1, (input.overallScore - condition.overall_min) / 30 + 0.5)
      : Math.max(0, 1 - (condition.overall_min - input.overallScore) / 30);
    checks.push({ passes, proximity, label: `الكلي >= ${condition.overall_min}` });
  }

  if (condition.overall_max !== undefined) {
    const passes = input.overallScore <= condition.overall_max;
    const proximity = passes
      ? Math.min(1, (condition.overall_max - input.overallScore) / 30 + 0.5)
      : Math.max(0, 1 - (input.overallScore - condition.overall_max) / 30);
    checks.push({ passes, proximity, label: `الكلي <= ${condition.overall_max}` });
  }

  // --- التحقق من شروط التقلب ---
  // NOTE on direction:
  //   input.volatilityScore is 0-100 where HIGHER = MORE STABLE
  //   (confirmed by volatility.ts cvToScore — low CV maps to high score).
  //   However, the phase conditions (volatility_min/volatility_max) are
  //   written in terms of RAW VOLATILITY / INSTABILITY
  //   (e.g. overheated requires "volatility > 70", stable requires "volatility < 40").
  //   So we convert stability → instability once here and use `instability`
  //   semantics consistently in every comparison below.
  const instability = 100 - input.volatilityScore;

  if (condition.volatility_min !== undefined) {
    const passes = instability >= condition.volatility_min;
    const proximity = passes
      ? Math.min(1, (instability - condition.volatility_min) / 30 + 0.5)
      : Math.max(0, 1 - (condition.volatility_min - instability) / 30);
    checks.push({ passes, proximity, label: `التقلب >= ${condition.volatility_min}` });
  }

  if (condition.volatility_max !== undefined) {
    const passes = instability <= condition.volatility_max;
    const proximity = passes
      ? Math.min(1, (condition.volatility_max - instability) / 30 + 0.5)
      : Math.max(0, 1 - (instability - condition.volatility_max) / 30);
    checks.push({ passes, proximity, label: `التقلب <= ${condition.volatility_max}` });
  }

  // --- التحقق من شروط السيولة ---
  if (condition.liquidity_min !== undefined) {
    const passes = input.liquidityScore >= condition.liquidity_min;
    const proximity = passes
      ? Math.min(1, (input.liquidityScore - condition.liquidity_min) / 30 + 0.5)
      : Math.max(0, 1 - (condition.liquidity_min - input.liquidityScore) / 30);
    checks.push({ passes, proximity, label: `السيولة >= ${condition.liquidity_min}` });
  }

  if (condition.liquidity_max !== undefined) {
    const passes = input.liquidityScore <= condition.liquidity_max;
    const proximity = passes
      ? Math.min(1, (condition.liquidity_max - input.liquidityScore) / 30 + 0.5)
      : Math.max(0, 1 - (input.liquidityScore - condition.liquidity_max) / 30);
    checks.push({ passes, proximity, label: `السيولة <= ${condition.liquidity_max}` });
  }

  // --- التحقق من شروط القيمة النسبية ---
  if (condition.relative_value_min !== undefined) {
    const passes = input.relativeValueScore >= condition.relative_value_min;
    const proximity = passes
      ? Math.min(1, (input.relativeValueScore - condition.relative_value_min) / 30 + 0.5)
      : Math.max(0, 1 - (condition.relative_value_min - input.relativeValueScore) / 30);
    checks.push({ passes, proximity, label: `القيمة النسبية >= ${condition.relative_value_min}` });
  }

  if (condition.relative_value_max !== undefined) {
    const passes = input.relativeValueScore <= condition.relative_value_max;
    const proximity = passes
      ? Math.min(1, (condition.relative_value_max - input.relativeValueScore) / 30 + 0.5)
      : Math.max(0, 1 - (input.relativeValueScore - condition.relative_value_max) / 30);
    checks.push({ passes, proximity, label: `القيمة النسبية <= ${condition.relative_value_max}` });
  }

  // --- النتيجة ---
  if (checks.length === 0) {
    return { matches: false, score: 0, matched: [] };
  }

  const allPass = checks.every((c) => c.passes);
  const avgProximity = checks.reduce((s, c) => s + c.proximity, 0) / checks.length;
  const matched = checks.filter((c) => c.passes).map((c) => c.label);

  return {
    matches: allPass,
    score: allPass ? avgProximity : avgProximity * 0.7,
    matched,
  };
}

// ============================================================================
// الحساب الرئيسي — Main Inference
// ============================================================================

/**
 * يستنتج مرحلة السوق من الدرجات الحالية
 *
 * الخوارزمية:
 * 1. تقييم كل شرط من شروط المراحل
 * 2. ترتيب المراحل حسب درجة التوافق
 * 3. اختيار المرحلة الاعلى توافقا
 * 4. حساب الثقة من الفارق بين الاولى والثانية
 *
 * ترتيب الاولوية عند التعادل:
 * overheated > weak > rising > early_opportunity > stable
 *
 * @param input - درجات المنطقة الحالية
 * @param conditions - شروط المراحل (افتراضي: الشروط المعيارية)
 * @returns مرحلة السوق المُستنتجة مع التفاصيل
 */
export function inferMarketPhase(
  input: PhaseInferenceInput,
  conditions: MarketPhaseCondition[] = DEFAULT_PHASE_CONDITIONS
): PhaseInferenceResult {
  // --- تقييم كل مرحلة ---
  const candidates: (PhaseCandidate & {
    matched: string[];
    exactMatch: boolean;
  })[] = conditions.map((condition) => {
    const evaluation = evaluateCondition(condition, input);
    return {
      phase: condition.phase,
      matchScore: evaluation.score,
      labelAr: MARKET_PHASE_LABELS[condition.phase],
      matched: evaluation.matched,
      exactMatch: evaluation.matches,
    };
  });

  // --- ترتيب حسب: التطابق التام اولا، ثم درجة التوافق ---
  const priorityOrder: Record<MarketPhase, number> = {
    overheated: 5,
    weak: 4,
    rising: 3,
    early_opportunity: 2,
    stable: 1,
  };

  candidates.sort((a, b) => {
    // التطابق التام اولا
    if (a.exactMatch && !b.exactMatch) return -1;
    if (!a.exactMatch && b.exactMatch) return 1;
    // ثم درجة التوافق
    if (Math.abs(a.matchScore - b.matchScore) > 0.05) {
      return b.matchScore - a.matchScore;
    }
    // ثم الاولوية
    return priorityOrder[b.phase] - priorityOrder[a.phase];
  });

  const best = candidates[0];
  const secondBest = candidates.length > 1 ? candidates[1] : null;

  // --- حساب الثقة ---
  let confidence: number;
  if (best.exactMatch) {
    // تطابق تام — ثقة عالية
    const gap = secondBest ? best.matchScore - secondBest.matchScore : 0.5;
    confidence = Math.min(1, 0.7 + gap * 0.6);
  } else {
    // لا يوجد تطابق تام — ثقة اقل
    confidence = Math.min(0.6, best.matchScore * 0.7);
  }
  confidence = Math.round(confidence * 100) / 100;

  // --- البدائل (استبعاد الاول) ---
  const alternatives: PhaseCandidate[] = candidates.slice(1).map((c) => ({
    phase: c.phase,
    matchScore: Math.round(c.matchScore * 100) / 100,
    labelAr: c.labelAr,
  }));

  return {
    phase: best.phase,
    confidence,
    labelAr: best.labelAr,
    matchedConditions: best.matched,
    alternatives,
  };
}

/**
 * يحسب مرحلة السوق من درجات ScoringOutput مباشرة
 *
 * دالة مختصرة تقبل الدرجات الست النهائية وتحولها
 * الى مدخلات inferMarketPhase
 *
 * @param scores - الدرجات الست من ScoringOutput
 * @param relativeValueScore - درجة القيمة النسبية (مطلوبة — ليست من الدرجات الست)
 * @param conditions - شروط المراحل (اختياري)
 */
export function inferPhaseFromScores(
  scores: {
    overall_score: number;
    momentum_score: number;
    liquidity_score: number;
    risk_score: number;
  },
  relativeValueScore: number,
  conditions?: MarketPhaseCondition[]
): PhaseInferenceResult {
  // volatilityScore ≈ inverse of risk_score (as an approximation)
  // In the full engine, we pass the actual volatility score
  const volatilityEstimate = 100 - scores.risk_score;

  return inferMarketPhase(
    {
      momentumScore: scores.momentum_score,
      overallScore: scores.overall_score,
      volatilityScore: volatilityEstimate,
      liquidityScore: scores.liquidity_score,
      relativeValueScore,
    },
    conditions
  );
}
