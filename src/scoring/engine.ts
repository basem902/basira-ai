/**
 * Basira AI - Scoring Engine
 * المحرك الرئيسي للتقييم — يجمع كل الاشارات والاوزان
 *
 * المحرك يستقبل بيانات السوق الخام ويُخرج:
 * 1. الدرجات الست (ScoringOutput)
 * 2. مرحلة السوق (MarketPhase)
 * 3. بطاقة التقييم الشاملة (NeighborhoodScorecard)
 */

import type { MarketPhase } from '@/types/database';
import type {
  ScoringWeights,
  ScoringOutput,
  SignalResult,
  SignalCategory,
  NeighborhoodScorecard,
  ScoringEngineConfig,
  MarketPhaseCondition,
} from '@/types/scoring';
import { DEFAULT_ENGINE_CONFIG, MARKET_PHASE_LABELS } from '@/types/scoring';

import { SCORING_WEIGHTS, validateWeights } from './weights';
import { calculateMomentum, type MomentumInput } from './signals/momentum';
import { calculateLiquidity, type LiquidityInput } from './signals/liquidity';
import { calculatePricing, type PricingInput, type PriceDataPoint } from './signals/pricing';
import { calculateVolatility, type VolatilityInput } from './signals/volatility';
import { calculateRisk } from './signals/risk';
import { calculateOpportunity } from './signals/opportunity';
import { inferMarketPhase, type PhaseInferenceInput, type PhaseInferenceResult } from './phases';

// ============================================================================
// الانواع — Types
// ============================================================================

/** بيانات الصفقة الخام */
export interface TransactionData {
  /** التاريخ (ISO string) */
  date: string;
  /** السعر الاجمالي */
  price: number;
  /** المساحة بالمتر المربع */
  areaSqm: number;
  /** سعر المتر المربع */
  pricePerSqm: number;
}

/** مقاييس السوق المجمعة */
export interface MarketMetrics {
  /** عدد الصفقات في الفترة */
  transactionCount: number;
  /** اجمالي حجم الصفقات */
  totalVolume: number;
  /** متوسط ايام العرض قبل البيع */
  avgDaysOnMarket: number;
  /** متوسط عدد الصفقات للمناطق المشابهة */
  benchmarkTransactionCount: number;
  /** متوسط الحجم للمناطق المشابهة */
  benchmarkVolume: number;
  /** متوسط ايام العرض للمناطق المشابهة */
  benchmarkDaysOnMarket: number;
  /** اسعار المقارنة من مناطق مشابهة */
  comparablePrices?: number[];
  /** متوسط سعر المتر في المناطق المشابهة */
  benchmarkPricePerSqm?: number;
  /** نسبة النمو السنوية المتوقعة */
  expectedGrowthRate?: number;
}

/** بيانات الحي للتقييم */
export interface NeighborhoodData {
  /** معرف الحي */
  neighborhoodId: string;
  /** اسم الحي بالعربية */
  neighborhoodNameAr: string;
  /** اسم المدينة بالعربية */
  cityNameAr: string;
}

/** مدخلات حساب درجة المنطقة */
export interface AreaScoreInput {
  /** بيانات الصفقات */
  transactions: TransactionData[];
  /** مقاييس السوق */
  metrics: MarketMetrics;
  /** الفترة الزمنية بالايام (افتراضي: 90) */
  periodDays?: number;
}

/** نتائج جميع الاشارات الفردية */
export interface SignalBreakdown {
  momentum: { score: number; confidence: number };
  liquidity: { score: number; confidence: number };
  medianPrice: { score: number; confidence: number };
  avgPrice: { score: number; confidence: number };
  volatility: { score: number; confidence: number };
  consistency: { score: number; confidence: number };
  relativeValue: { score: number; confidence: number };
  risk: { score: number; confidence: number };
  opportunity: { score: number; confidence: number };
}

/** نتيجة التقييم الكاملة */
export interface ScoringResult {
  /** الدرجات الست */
  scores: ScoringOutput;
  /** مرحلة السوق */
  phase: PhaseInferenceResult;
  /** تفصيل الاشارات */
  breakdown: SignalBreakdown;
  /** اشارات SignalResult للتخزين */
  signals: SignalResult[];
  /** مستوى الثقة العام (0-1) */
  overallConfidence: number;
  /** عدد الصفقات المستخدمة */
  dataPointCount: number;
  /** هل البيانات كافية للتقييم الموثوق */
  sufficientData: boolean;
}

// ============================================================================
// ثوابت — Constants
// ============================================================================

/** الحد الادنى للصفقات لتقييم موثوق */
const DEFAULT_MIN_TRANSACTIONS = 10;

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * ينشئ اشارة SignalResult قياسية
 */
function createSignalResult(
  category: SignalCategory,
  rawValue: number,
  normalizedValue: number,
  weight: number,
  confidence: number,
  descriptionAr: string
): SignalResult {
  const weightedValue = normalizedValue * weight;
  const severity =
    normalizedValue >= 80 ? 'critical' as const :
    normalizedValue >= 60 ? 'high' as const :
    normalizedValue >= 40 ? 'medium' as const : 'low' as const;

  return {
    category,
    raw_value: rawValue,
    normalized_value: normalizedValue,
    weighted_value: Math.round(weightedValue * 100) / 100,
    confidence,
    severity,
    description_ar: descriptionAr,
  };
}

/**
 * يحسب درجة الاتساق (consistency) من تاريخ الاسعار
 *
 * الاتساق = مدى انتظام حركة الاسعار (قليل القفزات المفاجئة)
 * يقيس نسبة التغيرات الشهرية التي تقع ضمن نطاق معقول
 */
function calculateConsistency(prices: number[]): {
  score: number;
  confidence: number;
} {
  if (prices.length < 4) {
    return { score: 50, confidence: 0 };
  }

  // حساب التغيرات المتتالية
  const changes: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    if (prices[i - 1] > 0) {
      changes.push(((prices[i] - prices[i - 1]) / prices[i - 1]) * 100);
    }
  }

  if (changes.length < 2) {
    return { score: 50, confidence: 0.2 };
  }

  // متوسط التغير المطلق
  const avgAbsChange =
    changes.reduce((s, c) => s + Math.abs(c), 0) / changes.length;

  // عدد التغيرات "المعقولة" (ضمن 5%)
  const reasonableCount = changes.filter((c) => Math.abs(c) <= 5).length;
  const reasonableRatio = reasonableCount / changes.length;

  // عدد انعكاسات الاتجاه
  let reversals = 0;
  for (let i = 1; i < changes.length; i++) {
    if (
      (changes[i] > 0 && changes[i - 1] < 0) ||
      (changes[i] < 0 && changes[i - 1] > 0)
    ) {
      reversals++;
    }
  }
  const reversalRatio =
    changes.length > 1 ? reversals / (changes.length - 1) : 0;

  // الدرجة المركبة
  const consistencyScore =
    reasonableRatio * 50 + // 50% من التغيرات المعقولة
    (1 - Math.min(1, avgAbsChange / 10)) * 30 + // 30% من قلة التغير
    (1 - reversalRatio) * 20; // 20% من قلة الانعكاسات

  const score = Math.max(0, Math.min(100, Math.round(consistencyScore)));
  const confidence = Math.min(1, changes.length / 10);

  return { score, confidence };
}

/**
 * يحسب درجة القيمة النسبية (relative value)
 *
 * يقارن اسعار المنطقة بالمعيار — اقل من المعيار = قيمة نسبية اعلى
 */
function calculateRelativeValue(
  avgPricePerSqm: number,
  benchmarkPricePerSqm?: number,
  comparablePrices?: number[]
): { score: number; confidence: number } {
  if (!benchmarkPricePerSqm && (!comparablePrices || comparablePrices.length === 0)) {
    return { score: 50, confidence: 0 };
  }

  let benchmark = benchmarkPricePerSqm;
  if (!benchmark && comparablePrices && comparablePrices.length > 0) {
    benchmark =
      comparablePrices.reduce((s, p) => s + p, 0) / comparablePrices.length;
  }

  if (!benchmark || benchmark === 0 || avgPricePerSqm === 0) {
    return { score: 50, confidence: 0 };
  }

  // نسبة السعر الى المعيار
  const ratio = avgPricePerSqm / benchmark;

  // ratio < 1 = ارخص من المعيار = قيمة نسبية اعلى
  // ratio = 0.7 → score ~80
  // ratio = 1.0 → score ~50
  // ratio = 1.3 → score ~20
  const score = Math.max(0, Math.min(100, Math.round((1.5 - ratio) * 66.67)));

  const confidence = comparablePrices
    ? Math.min(1, comparablePrices.length / 10)
    : benchmarkPricePerSqm ? 0.7 : 0;

  return { score, confidence };
}

/**
 * يحسب مستوى الثقة العام من ثقة الاشارات الفرعية
 */
function calculateOverallConfidence(
  signalConfidences: number[],
  dataPointCount: number,
  minTransactions: number
): number {
  if (signalConfidences.length === 0) return 0;

  const avgSignalConfidence =
    signalConfidences.reduce((s, c) => s + c, 0) / signalConfidences.length;

  const dataSufficiency = Math.min(1, dataPointCount / minTransactions);

  const confidence =
    avgSignalConfidence * 0.6 + dataSufficiency * 0.4;

  return Math.round(Math.min(1, confidence) * 100) / 100;
}

// ============================================================================
// الحساب الرئيسي — Main Engine
// ============================================================================

/**
 * يحسب درجة المنطقة الكاملة من بيانات الصفقات والمقاييس
 *
 * هذه هي الدالة الاساسية للمحرك — تشغل جميع الاشارات،
 * تطبق الاوزان، وتعيد الدرجات الست مع مرحلة السوق
 *
 * @param input - بيانات الصفقات والمقاييس
 * @param weights - اوزان مخصصة (اختياري — الافتراضي: SCORING_WEIGHTS)
 * @param config - اعدادات المحرك (اختياري)
 * @returns نتيجة التقييم الكاملة
 */
export function calculateAreaScore(
  input: AreaScoreInput,
  weights: ScoringWeights = SCORING_WEIGHTS,
  config: Partial<ScoringEngineConfig> = {}
): ScoringResult {
  const {
    min_transactions = DEFAULT_MIN_TRANSACTIONS,
    default_period_days = 90,
    phase_conditions,
  } = { ...DEFAULT_ENGINE_CONFIG, ...config };

  const periodDays = input.periodDays ?? default_period_days;
  const { transactions, metrics } = input;

  // --- التحقق من الاوزان ---
  const validation = validateWeights(weights);
  if (!validation.valid) {
    throw new Error(`اوزان غير صالحة: ${validation.errors.join(' | ')}`);
  }

  // --- اعداد البيانات ---
  const sortedTransactions = [...transactions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const prices = sortedTransactions.map((t) => t.pricePerSqm);
  const sufficientData = transactions.length >= min_transactions;

  // --- 1. حساب الزخم ---
  const momentumInput: MomentumInput = {
    priceHistory: sortedTransactions.map((t) => ({
      date: t.date,
      price: t.pricePerSqm,
    })),
    shortPeriodDays: Math.min(30, periodDays),
    longPeriodDays: periodDays,
  };
  const momentumResult = calculateMomentum(momentumInput);

  // --- 2. حساب السيولة ---
  const liquidityInput: LiquidityInput = {
    transactionCount: metrics.transactionCount,
    totalVolume: metrics.totalVolume,
    avgDaysOnMarket: metrics.avgDaysOnMarket,
    benchmarkTransactionCount: metrics.benchmarkTransactionCount,
    benchmarkVolume: metrics.benchmarkVolume,
    benchmarkDaysOnMarket: metrics.benchmarkDaysOnMarket,
    periodDays,
  };
  const liquidityResult = calculateLiquidity(liquidityInput);

  // --- 3. حساب التسعير (الوسيط والمتوسط) ---
  const pricingInput: PricingInput = {
    priceHistory: sortedTransactions.map(
      (t): PriceDataPoint => ({
        date: t.date,
        pricePerSqm: t.pricePerSqm,
        areaSqm: t.areaSqm,
      })
    ),
    comparablePrices: metrics.comparablePrices,
    periodDays,
  };
  const pricingResult = calculatePricing(pricingInput);

  // --- 4. حساب التقلب ---
  const volatilityInput: VolatilityInput = {
    prices,
    benchmarkPrices: metrics.comparablePrices,
  };
  const volatilityResult = calculateVolatility(volatilityInput);

  // --- 5. حساب الاتساق ---
  const consistencyResult = calculateConsistency(prices);

  // --- 6. حساب القيمة النسبية ---
  const avgPricePerSqm =
    prices.length > 0
      ? prices.reduce((s, p) => s + p, 0) / prices.length
      : 0;
  const relativeValueResult = calculateRelativeValue(
    avgPricePerSqm,
    metrics.benchmarkPricePerSqm,
    metrics.comparablePrices
  );

  // --- 7. حساب المخاطر ---
  const riskResult = calculateRisk({
    volatilityScore: volatilityResult.score,
    liquidityScore: liquidityResult.score,
    priceChangePercent: pricingResult.avg.changePercent,
    transactionCount: metrics.transactionCount,
    coefficientOfVariation: volatilityResult.coefficientOfVariation,
  });

  // --- 8. حساب الفرصة ---
  const opportunityResult = calculateOpportunity({
    momentumScore: momentumResult.score,
    relativeValueScore: relativeValueResult.score,
    growthRatePercent: metrics.expectedGrowthRate,
    avgPricePerSqm,
    benchmarkPricePerSqm: metrics.benchmarkPricePerSqm,
    liquidityScore: liquidityResult.score,
    volatilityScore: volatilityResult.score,
  });

  // --- حساب الدرجة الكلية ---
  const weightedComponents = {
    momentum: momentumResult.score * weights.momentum,
    liquidity: liquidityResult.score * weights.liquidity,
    medianPriceMovement: pricingResult.medianScore * weights.medianPriceMovement,
    avgPriceMovement: pricingResult.avgScore * weights.avgPriceMovement,
    volatility: volatilityResult.score * weights.volatility,
    consistency: consistencyResult.score * weights.consistency,
    relativeValue: relativeValueResult.score * weights.relativeValue,
    riskIndicators: (100 - riskResult.score) * weights.riskIndicators,
  };

  const overallScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        Object.values(weightedComponents).reduce((s, v) => s + v, 0)
      )
    )
  );

  // --- ثقة التسعير ---
  const pricingConfidence = Math.round(
    (pricingResult.confidence * 0.5 +
      volatilityResult.confidence * 0.3 +
      consistencyResult.confidence * 0.2) *
      100
  );

  // --- الدرجات الست ---
  const scores: ScoringOutput = {
    overall_score: overallScore,
    opportunity_score: opportunityResult.score,
    risk_score: riskResult.score,
    liquidity_score: liquidityResult.score,
    momentum_score: momentumResult.score,
    pricing_confidence: Math.max(0, Math.min(100, pricingConfidence)),
  };

  // --- استنتاج مرحلة السوق ---
  const phaseInput: PhaseInferenceInput = {
    momentumScore: momentumResult.score,
    overallScore,
    volatilityScore: volatilityResult.score,
    liquidityScore: liquidityResult.score,
    relativeValueScore: relativeValueResult.score,
  };
  const phase = inferMarketPhase(phaseInput, phase_conditions);

  // --- تحديث مرحلة السوق في المخاطر والفرصة ---
  // اعادة الحساب مع المرحلة المُستنتجة
  const riskWithPhase = calculateRisk({
    volatilityScore: volatilityResult.score,
    liquidityScore: liquidityResult.score,
    priceChangePercent: pricingResult.avg.changePercent,
    marketPhase: phase.phase,
    transactionCount: metrics.transactionCount,
    coefficientOfVariation: volatilityResult.coefficientOfVariation,
  });

  const opportunityWithPhase = calculateOpportunity({
    momentumScore: momentumResult.score,
    relativeValueScore: relativeValueResult.score,
    marketPhase: phase.phase,
    growthRatePercent: metrics.expectedGrowthRate,
    avgPricePerSqm,
    benchmarkPricePerSqm: metrics.benchmarkPricePerSqm,
    liquidityScore: liquidityResult.score,
    volatilityScore: volatilityResult.score,
  });

  // تحديث الدرجات النهائية بعد اضافة المرحلة
  scores.risk_score = riskWithPhase.score;
  scores.opportunity_score = opportunityWithPhase.score;

  // --- تفصيل الاشارات ---
  const breakdown: SignalBreakdown = {
    momentum: { score: momentumResult.score, confidence: momentumResult.confidence },
    liquidity: { score: liquidityResult.score, confidence: liquidityResult.confidence },
    medianPrice: { score: pricingResult.medianScore, confidence: pricingResult.confidence },
    avgPrice: { score: pricingResult.avgScore, confidence: pricingResult.confidence },
    volatility: { score: volatilityResult.score, confidence: volatilityResult.confidence },
    consistency: { score: consistencyResult.score, confidence: consistencyResult.confidence },
    relativeValue: { score: relativeValueResult.score, confidence: relativeValueResult.confidence },
    risk: { score: riskWithPhase.score, confidence: riskWithPhase.confidence },
    opportunity: { score: opportunityWithPhase.score, confidence: opportunityWithPhase.confidence },
  };

  // --- بناء SignalResult[] ---
  const signals: SignalResult[] = [
    createSignalResult(
      'momentum',
      momentumResult.rateOfChange,
      momentumResult.score,
      weights.momentum,
      momentumResult.confidence,
      momentumResult.descriptionAr
    ),
    createSignalResult(
      'liquidity',
      liquidityResult.transactionFrequency,
      liquidityResult.score,
      weights.liquidity,
      liquidityResult.confidence,
      liquidityResult.descriptionAr
    ),
    createSignalResult(
      'median_price',
      pricingResult.median.changePercent,
      pricingResult.medianScore,
      weights.medianPriceMovement,
      pricingResult.confidence,
      pricingResult.median.descriptionAr
    ),
    createSignalResult(
      'avg_price',
      pricingResult.avg.changePercent,
      pricingResult.avgScore,
      weights.avgPriceMovement,
      pricingResult.confidence,
      pricingResult.avg.descriptionAr
    ),
    createSignalResult(
      'volatility',
      volatilityResult.coefficientOfVariation,
      volatilityResult.score,
      weights.volatility,
      volatilityResult.confidence,
      volatilityResult.descriptionAr
    ),
    createSignalResult(
      'consistency',
      consistencyResult.score,
      consistencyResult.score,
      weights.consistency,
      consistencyResult.confidence,
      `درجة الاتساق: ${consistencyResult.score}`
    ),
    createSignalResult(
      'relative_value',
      relativeValueResult.score,
      relativeValueResult.score,
      weights.relativeValue,
      relativeValueResult.confidence,
      `القيمة النسبية: ${relativeValueResult.score}`
    ),
    createSignalResult(
      'risk',
      riskWithPhase.score,
      100 - riskWithPhase.score, // invert for weighted contribution
      weights.riskIndicators,
      riskWithPhase.confidence,
      riskWithPhase.descriptionAr
    ),
  ];

  // --- الثقة العامة ---
  const signalConfidences = [
    momentumResult.confidence,
    liquidityResult.confidence,
    pricingResult.confidence,
    volatilityResult.confidence,
    consistencyResult.confidence,
    relativeValueResult.confidence,
  ];
  const overallConfidence = calculateOverallConfidence(
    signalConfidences,
    transactions.length,
    min_transactions
  );

  return {
    scores,
    phase,
    breakdown,
    signals,
    overallConfidence,
    dataPointCount: transactions.length,
    sufficientData,
  };
}

// ============================================================================
// حساب مرحلة السوق مباشرة — Direct Phase Calculation
// ============================================================================

/**
 * يحسب مرحلة السوق من درجات جاهزة
 *
 * @param scores - الدرجات المحسوبة مسبقا
 * @param relativeValueScore - درجة القيمة النسبية
 * @param volatilityScore - درجة التقلب
 * @param conditions - شروط المراحل (اختياري)
 */
export function calculateMarketPhase(
  scores: ScoringOutput,
  relativeValueScore: number,
  volatilityScore: number,
  conditions?: MarketPhaseCondition[]
): PhaseInferenceResult {
  return inferMarketPhase(
    {
      momentumScore: scores.momentum_score,
      overallScore: scores.overall_score,
      volatilityScore,
      liquidityScore: scores.liquidity_score,
      relativeValueScore,
    },
    conditions
  );
}

// ============================================================================
// بطاقة التقييم الشاملة — Full Scorecard
// ============================================================================

/**
 * ينشئ بطاقة تقييم شاملة للحي
 *
 * يجمع كل المعلومات في هيكل واحد جاهز للعرض والتخزين
 *
 * @param neighborhood - بيانات الحي
 * @param transactions - بيانات الصفقات
 * @param metrics - مقاييس السوق
 * @param weights - اوزان مخصصة (اختياري)
 * @param config - اعدادات المحرك (اختياري)
 * @returns بطاقة التقييم الشاملة
 */
export function generateScorecard(
  neighborhood: NeighborhoodData,
  transactions: TransactionData[],
  metrics: MarketMetrics,
  weights: ScoringWeights = SCORING_WEIGHTS,
  config: Partial<ScoringEngineConfig> = {}
): NeighborhoodScorecard {
  const result = calculateAreaScore(
    { transactions, metrics },
    weights,
    config
  );

  // --- بناء الملخص العربي ---
  const phaseLabel = MARKET_PHASE_LABELS[result.phase.phase];
  const overallLevel =
    result.scores.overall_score >= 80 ? 'ممتاز' :
    result.scores.overall_score >= 60 ? 'جيد' :
    result.scores.overall_score >= 40 ? 'متوسط' :
    result.scores.overall_score >= 20 ? 'ضعيف' : 'ضعيف جدا';

  const dataNote = result.sufficientData
    ? ''
    : ' (تنبيه: بيانات محدودة — الثقة في النتائج منخفضة)';

  const summaryAr = [
    `حي ${neighborhood.neighborhoodNameAr} — ${neighborhood.cityNameAr}`,
    `التقييم العام: ${overallLevel} (${result.scores.overall_score}/100)`,
    `مرحلة السوق: ${phaseLabel}`,
    `الفرصة: ${result.scores.opportunity_score}/100 | المخاطر: ${result.scores.risk_score}/100`,
    `السيولة: ${result.scores.liquidity_score}/100 | الزخم: ${result.scores.momentum_score}/100`,
    `ثقة التسعير: ${result.scores.pricing_confidence}/100`,
    dataNote,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    neighborhood_id: neighborhood.neighborhoodId,
    neighborhood_name_ar: neighborhood.neighborhoodNameAr,
    city_name_ar: neighborhood.cityNameAr,
    scores: result.scores,
    market_phase: result.phase.phase,
    phase_confidence: result.phase.confidence,
    signals: result.signals,
    weights,
    calculated_at: new Date().toISOString(),
    summary_ar: summaryAr,
  };
}
