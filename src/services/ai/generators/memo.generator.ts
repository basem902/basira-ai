/**
 * Basira AI - Memo Generator
 * مولد المذكرات الاستثمارية
 *
 * يأخذ بيانات حي ودرجاته ويولد مذكرة استثمارية مهنية
 * يستخدم قالب investment-memo مع حسابات مالية
 */

import type {
  GeneratedInsightOutput,
  InsightMarketContext,
  InsightMetadata,
} from '@/types/insights';
import type { ScoringOutput } from '@/types/scoring';
import type { MarketPhase } from '@/types/database';
import { isLlmEnabled, generateText } from '@/lib/claude-client';
import {
  renderInvestmentMemo,
  generateInvestmentMemoTitle,
  determineRecommendation,
  type InvestmentMemoData,
  type ComparableNeighborhood,
} from '../templates/investment-memo';

// ============================================================================
// مسار LLM — LLM Path (اختياري)
// ============================================================================

async function tryLlm(
  userPrompt: string,
  systemPrompt: string,
): Promise<string | null> {
  if (!isLlmEnabled()) return null;
  try {
    return await generateText({
      systemPrompt,
      userPrompt,
      maxTokens: 2048,
      temperature: 0.6,
    });
  } catch (err) {
    console.error('[memo.generator] LLM failed, falling back to template:', err);
    return null;
  }
}

// ============================================================================
// مدخلات المولد — Generator Input
// ============================================================================

/** مدخلات مولد المذكرة الاستثمارية */
export interface MemoGeneratorInput {
  /** سياق السوق */
  market_context: InsightMarketContext;
  /** احياء مقارنة (اختياري) */
  comparable_neighborhoods?: ComparableNeighborhood[];
  /** ملاحظات اضافية (اختياري) */
  additional_notes?: string;
  /** فترة احتفاظ مخصصة بالاشهر (افتراضي: 24) */
  holding_period_months?: number;
}

// ============================================================================
// حسابات مالية — Financial Calculations
// ============================================================================

/**
 * تقدير العائد السنوي المتوقع
 *
 * المنهجية:
 * - يبدأ من نسبة التغير السعري الحالية كأساس
 * - يعدل بناءً على الدرجات (الفرصة، الزخم، المخاطر)
 * - يأخذ في الاعتبار مرحلة السوق
 */
function estimateAnnualReturn(
  scores: ScoringOutput,
  marketPhase: MarketPhase,
  priceChangePct: number,
): number {
  // الاساس: التغير السعري السنوي المقدر
  let baseReturn = priceChangePct;

  // تعديل حسب مرحلة السوق
  const phaseMultipliers: Record<MarketPhase, number> = {
    rising: 1.15,
    stable: 1.0,
    overheated: 0.7,
    weak: 0.85,
    early_opportunity: 1.25,
  };
  baseReturn *= phaseMultipliers[marketPhase];

  // تعديل حسب الفرصة مقابل المخاطر
  const opportunityFactor = (scores.opportunity_score - 50) / 100;
  const riskPenalty = (scores.risk_score - 50) / 200;
  baseReturn += baseReturn * opportunityFactor;
  baseReturn -= baseReturn * riskPenalty;

  // تعديل حسب الزخم
  if (scores.momentum_score >= 70) {
    baseReturn *= 1.1;
  } else if (scores.momentum_score <= 30) {
    baseReturn *= 0.85;
  }

  // حدود معقولة
  return Math.max(-15, Math.min(30, baseReturn));
}

/**
 * تحديد فترة الاحتفاظ المقترحة
 *
 * - فرصة مبكرة: 36 شهر (3 سنوات) للاستفادة من النمو
 * - صاعد: 18-24 شهر
 * - مستقر: 24-36 شهر
 * - محموم: 6-12 شهر (خروج سريع)
 * - ضعيف: 36+ شهر (انتظار التعافي)
 */
function suggestHoldingPeriod(
  marketPhase: MarketPhase,
  scores: ScoringOutput,
): number {
  switch (marketPhase) {
    case 'early_opportunity':
      return 36;
    case 'rising':
      return scores.momentum_score >= 75 ? 18 : 24;
    case 'stable':
      return 30;
    case 'overheated':
      return 12;
    case 'weak':
      return 36;
    default:
      return 24;
  }
}

/**
 * توليد ملخص سريع للمذكرة
 */
function generateQuickSummary(
  ctx: InsightMarketContext,
  annualReturn: number,
  recommendation: string,
): string {
  const formatNum = (v: number) =>
    new Intl.NumberFormat('ar-SA').format(Math.round(v));

  return [
    `الحي: ${ctx.neighborhood_name_ar} — ${ctx.city_name_ar}`,
    `الدرجة الكلية: ${ctx.scores.overall_score}/100`,
    `متوسط السعر: ${formatNum(ctx.avg_price)} ريال/م²`,
    `العائد المتوقع: ${annualReturn.toFixed(1)}%`,
    `التوصية: ${recommendation}`,
  ].join(' | ');
}

// ============================================================================
// المولد الرئيسي — Main Generator
// ============================================================================

/**
 * توليد مذكرة استثمارية متكاملة
 *
 * يستخدم القوالب كأساس ثم يُعزز بمخرجات LLM عند توفر ANTHROPIC_API_KEY.
 * في حال فشل LLM، يستخدم النص المولد من القالب بدون تغيير.
 *
 * @param input بيانات الحي والدرجات
 * @returns مخرجات الرؤية المولدة
 */
export async function generateInvestmentMemoInsight(
  input: MemoGeneratorInput,
): Promise<GeneratedInsightOutput> {
  const startTime = performance.now();
  const ctx = input.market_context;

  // الحسابات المالية
  const annualReturn = estimateAnnualReturn(
    ctx.scores,
    ctx.market_phase,
    ctx.price_change_pct,
  );
  const holdingPeriod =
    input.holding_period_months ??
    suggestHoldingPeriod(ctx.market_phase, ctx.scores);

  // تجميع بيانات القالب
  const memoData: InvestmentMemoData = {
    market_context: ctx,
    expected_annual_return_pct: annualReturn,
    holding_period_months: holdingPeriod,
    comparable_neighborhoods: input.comparable_neighborhoods,
    additional_notes: input.additional_notes,
  };

  // توليد الاقسام (الاساس من القالب)
  const sections = renderInvestmentMemo(memoData);
  const title = generateInvestmentMemoTitle(memoData);

  // تجميع المحتوى (نسخة القالب)
  let content = sections
    .map((s) => `## ${s.title}\n\n${s.content}`)
    .join('\n\n---\n\n');

  // التوصية لحساب الثقة
  const recommendation = determineRecommendation(
    ctx.scores,
    ctx.market_phase,
    ctx.price_change_pct,
  );

  // محاولة تعزيز المحتوى عبر LLM
  let llmContent: string | null = null;
  if (isLlmEnabled()) {
    const systemPrompt =
      'أنت محلل عقاري خبير في السوق السعودي. اكتب مذكرة استثمارية احترافية باللغة العربية الفصحى، بلغة دقيقة ومنظمة، مع الحفاظ على الأرقام كما هي بدون اختلاق أو تحريف. رتب المحتوى في فقرات واضحة.';
    const userPrompt = [
      `اكتب مذكرة استثمارية عن حي ${ctx.neighborhood_name_ar} في ${ctx.city_name_ar}.`,
      '',
      'البيانات الرئيسية:',
      `- الدرجة الكلية: ${ctx.scores.overall_score}/100`,
      `- درجة الفرصة: ${ctx.scores.opportunity_score}/100`,
      `- درجة المخاطر: ${ctx.scores.risk_score}/100`,
      `- درجة الزخم: ${ctx.scores.momentum_score}/100`,
      `- درجة السيولة: ${ctx.scores.liquidity_score}/100`,
      `- ثقة التسعير: ${ctx.scores.pricing_confidence}%`,
      `- مرحلة السوق: ${ctx.market_phase}`,
      `- متوسط السعر: ${Math.round(ctx.avg_price)} ريال/م²`,
      `- الوسيط: ${Math.round(ctx.median_price)} ريال/م²`,
      `- عدد الصفقات: ${ctx.transaction_count}`,
      `- التغير السعري: ${ctx.price_change_pct.toFixed(1)}%`,
      `- التغير في الحجم: ${ctx.volume_change_pct.toFixed(1)}%`,
      `- العائد السنوي المتوقع: ${annualReturn.toFixed(1)}%`,
      `- فترة الاحتفاظ المقترحة: ${holdingPeriod} شهر`,
      `- التوصية: ${recommendation}`,
      '',
      input.additional_notes ? `ملاحظات اضافية: ${input.additional_notes}` : '',
      '',
      'اكتب المذكرة في اقسام: الملخص التنفيذي، تحليل الفرصة، تحليل المخاطر، التوصية. اجعلها 5-8 فقرات متوسطة.',
    ]
      .filter(Boolean)
      .join('\n');

    llmContent = await tryLlm(userPrompt, systemPrompt);
    if (llmContent) {
      content = llmContent.trim();
    }
  }

  const endTime = performance.now();

  const metadata: InsightMetadata = {
    generation_method: llmContent ? 'llm' : 'template',
    template_id: 'investment-memo-v1',
    model_id: llmContent ? 'claude-sonnet-4-5' : null,
    engine_version: '1.0.0',
    generation_time_ms: Math.round(endTime - startTime),
    data_points_count: 1 + (input.comparable_neighborhoods?.length ?? 0),
    data_period: {
      from: new Date().toISOString(),
      to: new Date().toISOString(),
    },
    confidence_score: calcMemoConfidence(ctx, input),
    warnings: generateMemoWarnings(ctx, recommendation),
  };

  return { title, content, sections, metadata };
}

// ============================================================================
// مساعدات — Helpers
// ============================================================================

/** حساب ثقة المذكرة */
function calcMemoConfidence(
  ctx: InsightMarketContext,
  input: MemoGeneratorInput,
): number {
  let confidence = ctx.scores.pricing_confidence;

  // تعزيز بعدد الصفقات
  if (ctx.transaction_count >= 30) confidence = Math.min(100, confidence + 10);
  else if (ctx.transaction_count < 10)
    confidence = Math.max(0, confidence - 15);

  // تعزيز بوجود مقارنات
  if (input.comparable_neighborhoods && input.comparable_neighborhoods.length >= 2) {
    confidence = Math.min(100, confidence + 5);
  }

  return Math.round(confidence);
}

/** توليد تحذيرات المذكرة */
function generateMemoWarnings(
  ctx: InsightMarketContext,
  recommendation: string,
): string[] | null {
  const warnings: string[] = [];

  if (ctx.transaction_count < 10) {
    warnings.push('عدد الصفقات منخفض — البيانات قد لا تكون كافية لتقييم دقيق.');
  }

  if (ctx.scores.pricing_confidence < 40) {
    warnings.push('ثقة التسعير منخفضة — يُنصح بالحصول على تقييم عقاري معتمد.');
  }

  if (ctx.market_phase === 'overheated') {
    warnings.push('السوق في حالة حمو زائد — مخاطر التصحيح السعري مرتفعة.');
  }

  if (recommendation === 'avoid' || recommendation === 'caution') {
    warnings.push('التوصية تشير الى ضرورة الحذر — يُنصح باستشارة متخصصين.');
  }

  const gapPct =
    ((ctx.avg_price - ctx.median_price) / ctx.median_price) * 100;
  if (Math.abs(gapPct) > 20) {
    warnings.push('فجوة كبيرة بين المتوسط والوسيط — وجود صفقات غير نمطية.');
  }

  return warnings.length > 0 ? warnings : null;
}
