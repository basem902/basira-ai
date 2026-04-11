/**
 * Basira AI - Scoring Weights Configuration
 * اوزان محرك التقييم — الاوزان الافتراضية ودوال التحقق
 *
 * المجموع الكلي للاوزان يجب ان يساوي 1.0 دائما
 */

import type { ScoringWeights } from '@/types/scoring';

// ============================================================================
// الاوزان الافتراضية — Default Weights
// ============================================================================

/**
 * الاوزان الافتراضية لمحرك التقييم — من خطة التنفيذ
 *
 * | الاشارة                | الوزن |
 * |------------------------|-------|
 * | الزخم                  | 0.20  |
 * | السيولة                | 0.15  |
 * | حركة الاسعار المتوسطة | 0.15  |
 * | حركة متوسط الاسعار    | 0.10  |
 * | التقلب                 | 0.10  |
 * | الاتساق                | 0.10  |
 * | القيمة النسبية         | 0.10  |
 * | مؤشرات المخاطر        | 0.10  |
 */
export const SCORING_WEIGHTS: Readonly<ScoringWeights> = Object.freeze({
  momentum: 0.20,
  liquidity: 0.15,
  medianPriceMovement: 0.15,
  avgPriceMovement: 0.10,
  volatility: 0.10,
  consistency: 0.10,
  relativeValue: 0.10,
  riskIndicators: 0.10,
});

/** الحد الاقصى المسموح للفرق عن 1.0 عند جمع الاوزان */
const WEIGHT_SUM_EPSILON = 0.0001;

/** الحد الادنى لقيمة اي وزن */
const MIN_WEIGHT_VALUE = 0;

/** الحد الاقصى لقيمة اي وزن */
const MAX_WEIGHT_VALUE = 1;

// ============================================================================
// دوال التحقق — Validation
// ============================================================================

/**
 * نتيجة التحقق من الاوزان
 */
export interface WeightValidationResult {
  /** هل الاوزان صالحة */
  valid: boolean;
  /** مجموع الاوزان الفعلي */
  sum: number;
  /** قائمة الاخطاء (فارغة اذا كانت الاوزان صالحة) */
  errors: string[];
}

/**
 * يتحقق من ان مجموع الاوزان يساوي 1.0 وان كل وزن ضمن النطاق المسموح
 *
 * @param weights - اوزان التقييم المراد التحقق منها
 * @returns نتيجة التحقق مع تفاصيل الاخطاء ان وجدت
 */
export function validateWeights(weights: ScoringWeights): WeightValidationResult {
  const errors: string[] = [];
  const entries = Object.entries(weights) as [keyof ScoringWeights, number][];

  for (const [key, value] of entries) {
    if (typeof value !== 'number' || Number.isNaN(value)) {
      errors.push(`الوزن "${key}" ليس رقما صالحا`);
      continue;
    }
    if (value < MIN_WEIGHT_VALUE) {
      errors.push(`الوزن "${key}" (${value}) اقل من الحد الادنى ${MIN_WEIGHT_VALUE}`);
    }
    if (value > MAX_WEIGHT_VALUE) {
      errors.push(`الوزن "${key}" (${value}) اعلى من الحد الاقصى ${MAX_WEIGHT_VALUE}`);
    }
  }

  const sum = entries.reduce((acc, [, v]) => acc + (typeof v === 'number' && !Number.isNaN(v) ? v : 0), 0);
  if (Math.abs(sum - 1.0) > WEIGHT_SUM_EPSILON) {
    errors.push(`مجموع الاوزان (${sum.toFixed(4)}) لا يساوي 1.0`);
  }

  return { valid: errors.length === 0, sum, errors };
}

/**
 * يتحقق بسرعة مما اذا كان مجموع الاوزان يساوي 1.0
 *
 * @param weights - اوزان التقييم
 * @returns true اذا كان المجموع 1.0 ضمن هامش الخطا المسموح
 */
export function weightsAreValid(weights: ScoringWeights): boolean {
  return validateWeights(weights).valid;
}

// ============================================================================
// انشاء اوزان مخصصة — Custom Weight Configs
// ============================================================================

/**
 * ينشئ اوزان مخصصة بدمج القيم المقدمة مع الاوزان الافتراضية
 *
 * ملاحظة: لن تتم اعادة التوزيع التلقائي — المستدعي مسؤول
 * عن ضمان ان المجموع يساوي 1.0
 *
 * @param overrides - الاوزان المراد تعديلها
 * @returns اوزان كاملة بعد الدمج
 * @throws Error اذا كان المجموع النهائي لا يساوي 1.0
 */
export function createCustomWeights(overrides: Partial<ScoringWeights>): ScoringWeights {
  const merged: ScoringWeights = { ...SCORING_WEIGHTS, ...overrides };
  const validation = validateWeights(merged);

  if (!validation.valid) {
    throw new Error(
      `اوزان غير صالحة: ${validation.errors.join(' | ')}`
    );
  }

  return merged;
}

/**
 * ينشئ اوزان مخصصة مع اعادة توزيع تلقائي
 *
 * يعيد توزيع الفرق الناتج عن تعديل بعض الاوزان على الاوزان المتبقية
 * نسبيا لقيمها الاصلية
 *
 * @param pinned - الاوزان المحددة مسبقا (لن تتغير)
 * @returns اوزان كاملة مجموعها 1.0
 * @throws Error اذا كان مجموع الاوزان المحددة >= 1.0
 */
export function createRebalancedWeights(
  pinned: Partial<ScoringWeights>
): ScoringWeights {
  const pinnedSum = Object.values(pinned).reduce(
    (acc, v) => acc + (typeof v === 'number' ? v : 0),
    0
  );

  if (pinnedSum >= 1.0) {
    throw new Error(
      `مجموع الاوزان المحددة (${pinnedSum.toFixed(4)}) يساوي او يتجاوز 1.0 — لا يوجد مساحة للاوزان المتبقية`
    );
  }

  const remaining = 1.0 - pinnedSum;
  const pinnedKeys = new Set(Object.keys(pinned) as (keyof ScoringWeights)[]);
  const defaultKeys = (Object.keys(SCORING_WEIGHTS) as (keyof ScoringWeights)[])
    .filter((k) => !pinnedKeys.has(k));

  const defaultRemainingSum = defaultKeys.reduce(
    (acc, k) => acc + SCORING_WEIGHTS[k],
    0
  );

  const result: ScoringWeights = { ...SCORING_WEIGHTS };

  // Apply pinned values
  for (const [key, value] of Object.entries(pinned) as [keyof ScoringWeights, number][]) {
    if (value !== undefined) {
      result[key] = value;
    }
  }

  // Redistribute remaining weight proportionally
  if (defaultRemainingSum > 0) {
    for (const key of defaultKeys) {
      result[key] = (SCORING_WEIGHTS[key] / defaultRemainingSum) * remaining;
    }
  } else if (defaultKeys.length > 0) {
    // All default remaining weights were 0 — distribute equally
    const equalShare = remaining / defaultKeys.length;
    for (const key of defaultKeys) {
      result[key] = equalShare;
    }
  }

  return result;
}

/**
 * اوزان متساوية — يعطي كل اشارة نفس الوزن
 *
 * @returns اوزان متساوية (كل وزن = 0.125)
 */
export function createEqualWeights(): ScoringWeights {
  const count = Object.keys(SCORING_WEIGHTS).length;
  const equalWeight = 1.0 / count;
  return {
    momentum: equalWeight,
    liquidity: equalWeight,
    medianPriceMovement: equalWeight,
    avgPriceMovement: equalWeight,
    volatility: equalWeight,
    consistency: equalWeight,
    relativeValue: equalWeight,
    riskIndicators: equalWeight,
  };
}
