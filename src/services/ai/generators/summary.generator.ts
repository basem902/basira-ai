/**
 * Basira AI - Summary Generator
 * مولد الملخص التنفيذي
 *
 * يأخذ بيانات السوق ويولد ملخصاً تنفيذياً متكاملاً
 * يستخدم قالب executive-summary مع حسابات احصائية
 */

import type {
  GeneratedInsightOutput,
  InsightMetadata,
} from '@/types/insights';
import type { MarketPhase } from '@/types/database';
import { isLlmEnabled, generateText } from '@/lib/claude-client';
import {
  renderExecutiveSummary,
  generateExecutiveSummaryTitle,
  type ExecutiveSummaryData,
  type TopNeighborhoodSummary,
  type PhaseDistribution,
} from '../templates/executive-summary';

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
    console.error('[summary.generator] LLM failed, falling back to template:', err);
    return null;
  }
}

// ============================================================================
// مدخلات المولد — Generator Input
// ============================================================================

/** بيانات سوق متعددة الاحياء */
export interface SummaryGeneratorInput {
  /** اسم المدينة بالعربية */
  city_name_ar: string;
  /** تسمية الفترة الزمنية */
  period_label: string;
  /** بيانات الاحياء */
  neighborhoods: NeighborhoodMarketData[];
}

/** بيانات سوق حي واحد */
export interface NeighborhoodMarketData {
  neighborhood_id: string;
  name_ar: string;
  overall_score: number;
  opportunity_score: number;
  risk_score: number;
  liquidity_score: number;
  momentum_score: number;
  pricing_confidence: number;
  market_phase: MarketPhase;
  avg_price: number;
  median_price: number;
  transaction_count: number;
  price_change_pct: number;
  volume_change_pct: number;
}

// ============================================================================
// حسابات احصائية — Statistical Calculations
// ============================================================================

/** حساب اجمالي الصفقات */
function calcTotalTransactions(neighborhoods: NeighborhoodMarketData[]): number {
  return neighborhoods.reduce((sum, n) => sum + n.transaction_count, 0);
}

/** حساب اجمالي حجم التداول */
function calcTotalVolume(neighborhoods: NeighborhoodMarketData[]): number {
  return neighborhoods.reduce(
    (sum, n) => sum + n.avg_price * n.transaction_count,
    0,
  );
}

/** حساب متوسط سعر المدينة (مرجح بعدد الصفقات) */
function calcWeightedAvgPrice(neighborhoods: NeighborhoodMarketData[]): number {
  const totalTransactions = calcTotalTransactions(neighborhoods);
  if (totalTransactions === 0) return 0;

  const weightedSum = neighborhoods.reduce(
    (sum, n) => sum + n.avg_price * n.transaction_count,
    0,
  );

  return weightedSum / totalTransactions;
}

/** حساب متوسط التغير السعري (مرجح) */
function calcWeightedPriceChange(
  neighborhoods: NeighborhoodMarketData[],
): number {
  const totalTransactions = calcTotalTransactions(neighborhoods);
  if (totalTransactions === 0) return 0;

  const weightedSum = neighborhoods.reduce(
    (sum, n) => sum + n.price_change_pct * n.transaction_count,
    0,
  );

  return weightedSum / totalTransactions;
}

/** استخراج افضل الاحياء */
function getTopNeighborhoods(
  neighborhoods: NeighborhoodMarketData[],
  count: number,
): TopNeighborhoodSummary[] {
  return [...neighborhoods]
    .sort((a, b) => b.overall_score - a.overall_score)
    .slice(0, count)
    .map((n) => ({
      name_ar: n.name_ar,
      overall_score: n.overall_score,
      market_phase: n.market_phase,
      avg_price: n.avg_price,
      price_change_pct: n.price_change_pct,
      transaction_count: n.transaction_count,
    }));
}

/** حساب توزيع مراحل السوق */
function calcPhaseDistribution(
  neighborhoods: NeighborhoodMarketData[],
): PhaseDistribution[] {
  const phaseCounts: Record<string, number> = {};

  for (const n of neighborhoods) {
    phaseCounts[n.market_phase] = (phaseCounts[n.market_phase] ?? 0) + 1;
  }

  const total = neighborhoods.length;

  return Object.entries(phaseCounts).map(([phase, count]) => ({
    phase: phase as MarketPhase,
    count,
    percentage: total > 0 ? (count / total) * 100 : 0,
  }));
}

/** استخراج الاتجاهات الرئيسية */
function detectKeyTrends(
  neighborhoods: NeighborhoodMarketData[],
): string[] {
  const trends: string[] = [];

  // اتجاه عام
  const avgChange = calcWeightedPriceChange(neighborhoods);
  if (avgChange > 5) {
    trends.push(
      `ارتفاع عام في الاسعار بمتوسط ${avgChange.toFixed(1)}% عبر احياء المدينة.`,
    );
  } else if (avgChange < -5) {
    trends.push(
      `تراجع عام في الاسعار بمتوسط ${Math.abs(avgChange).toFixed(1)}% عبر احياء المدينة.`,
    );
  } else {
    trends.push('استقرار نسبي في الاسعار عبر معظم الاحياء.');
  }

  // احياء في نمو سريع
  const fastGrowth = neighborhoods.filter((n) => n.price_change_pct > 10);
  if (fastGrowth.length > 0) {
    const names = fastGrowth
      .slice(0, 3)
      .map((n) => n.name_ar)
      .join('، ');
    trends.push(
      `نمو سعري متسارع في: ${names} (اكثر من 10%).`,
    );
  }

  // احياء فرص مبكرة
  const earlyOpportunities = neighborhoods.filter(
    (n) => n.market_phase === 'early_opportunity',
  );
  if (earlyOpportunities.length > 0) {
    const names = earlyOpportunities
      .slice(0, 3)
      .map((n) => n.name_ar)
      .join('، ');
    trends.push(
      `فرص مبكرة مرصودة في: ${names}.`,
    );
  }

  // تراجع في الحجم
  const volumeDecline = neighborhoods.filter(
    (n) => n.volume_change_pct < -15,
  );
  if (volumeDecline.length > 2) {
    trends.push(
      `تراجع ملحوظ في حجم الصفقات في ${volumeDecline.length} حي — مؤشر يستحق المتابعة.`,
    );
  }

  // ارتفاع المخاطر
  const highRisk = neighborhoods.filter((n) => n.risk_score > 65);
  if (highRisk.length > 0) {
    trends.push(
      `ارتفاع مؤشرات المخاطر في ${highRisk.length} حي — يُنصح بالحذر.`,
    );
  }

  return trends;
}

// ============================================================================
// المولد الرئيسي — Main Generator
// ============================================================================

/**
 * توليد ملخص تنفيذي متكامل
 *
 * يستخدم القوالب كأساس ثم يُعزز بمخرجات LLM عند توفر ANTHROPIC_API_KEY.
 * في حال فشل LLM، يستخدم النص المولد من القالب بدون تغيير.
 *
 * @param input بيانات المدينة والاحياء
 * @returns مخرجات الرؤية المولدة
 */
export async function generateExecutiveSummaryInsight(
  input: SummaryGeneratorInput,
): Promise<GeneratedInsightOutput> {
  const startTime = performance.now();

  // تجميع البيانات الاحصائية
  const summaryData: ExecutiveSummaryData = {
    city_name_ar: input.city_name_ar,
    period_label: input.period_label,
    total_transactions: calcTotalTransactions(input.neighborhoods),
    total_volume: calcTotalVolume(input.neighborhoods),
    city_avg_price: calcWeightedAvgPrice(input.neighborhoods),
    city_price_change_pct: calcWeightedPriceChange(input.neighborhoods),
    top_neighborhoods: getTopNeighborhoods(input.neighborhoods, 5),
    phase_distribution: calcPhaseDistribution(input.neighborhoods),
    key_trends: detectKeyTrends(input.neighborhoods),
  };

  // توليد الاقسام من القالب (الاساس)
  const sections = renderExecutiveSummary(summaryData);
  const title = generateExecutiveSummaryTitle(summaryData);

  // تجميع المحتوى الكلي من القالب
  let content = sections
    .map((s) => `## ${s.title}\n\n${s.content}`)
    .join('\n\n---\n\n');

  // محاولة تعزيز المحتوى عبر LLM اذا كان مهيأ
  let llmContent: string | null = null;
  if (isLlmEnabled()) {
    const systemPrompt =
      'أنت محلل عقاري خبير في السوق السعودي. اكتب محتوى احترافي باللغة العربية الفصحى، بلغة سلسة ومنظمة، مع الحفاظ على الدقة التحليلية وعدم اختلاق الأرقام.';
    const userPrompt = [
      `اكتب ملخصاً تنفيذياً لسوق العقار في ${input.city_name_ar} خلال ${input.period_label}.`,
      '',
      'البيانات الاحصائية:',
      `- اجمالي الصفقات: ${summaryData.total_transactions}`,
      `- متوسط السعر المرجح: ${Math.round(summaryData.city_avg_price)} ريال/م²`,
      `- التغير السعري: ${summaryData.city_price_change_pct.toFixed(1)}%`,
      `- عدد الاحياء المشمولة: ${input.neighborhoods.length}`,
      '',
      'افضل الاحياء (حسب الدرجة الكلية):',
      ...summaryData.top_neighborhoods.map(
        (n) => `- ${n.name_ar}: الدرجة ${n.overall_score}/100 | ${n.market_phase} | ${Math.round(n.avg_price)} ريال/م²`,
      ),
      '',
      'الاتجاهات الرئيسية المرصودة:',
      ...summaryData.key_trends.map((t) => `- ${t}`),
      '',
      'اكتب الملخص في 4-6 فقرات مترابطة. ابدأ بالسياق العام ثم حلل الاتجاهات ثم اذكر الفرص والمخاطر ثم اختم بتوقعات مختصرة.',
    ].join('\n');

    llmContent = await tryLlm(userPrompt, systemPrompt);
    if (llmContent) {
      content = llmContent.trim();
    }
  }

  const endTime = performance.now();

  // البيانات الوصفية
  const metadata: InsightMetadata = {
    generation_method: llmContent ? 'llm' : 'template',
    template_id: 'executive-summary-v1',
    model_id: llmContent ? 'claude-sonnet-4-5' : null,
    engine_version: '1.0.0',
    generation_time_ms: Math.round(endTime - startTime),
    data_points_count: input.neighborhoods.length,
    data_period: {
      from: new Date().toISOString(),
      to: new Date().toISOString(),
    },
    confidence_score: calcConfidenceScore(input.neighborhoods),
    warnings: generateWarnings(input.neighborhoods),
  };

  return { title, content, sections, metadata };
}

// ============================================================================
// مساعدات المولد — Generator Helpers
// ============================================================================

/** حساب درجة ثقة مجمعة */
function calcConfidenceScore(neighborhoods: NeighborhoodMarketData[]): number {
  if (neighborhoods.length === 0) return 0;

  // مبنية على عدد الاحياء وعدد الصفقات ومتوسط ثقة التسعير
  const avgConfidence =
    neighborhoods.reduce((sum, n) => sum + n.pricing_confidence, 0) /
    neighborhoods.length;
  const totalTransactions = calcTotalTransactions(neighborhoods);

  let score = avgConfidence;

  // تعزيز الثقة بعدد الصفقات
  if (totalTransactions >= 100) score = Math.min(100, score + 10);
  else if (totalTransactions >= 50) score = Math.min(100, score + 5);
  else if (totalTransactions < 20) score = Math.max(0, score - 15);

  // تعزيز الثقة بعدد الاحياء
  if (neighborhoods.length >= 10) score = Math.min(100, score + 5);
  else if (neighborhoods.length < 5) score = Math.max(0, score - 10);

  return Math.round(score);
}

/** توليد التحذيرات */
function generateWarnings(
  neighborhoods: NeighborhoodMarketData[],
): string[] | null {
  const warnings: string[] = [];

  const totalTransactions = calcTotalTransactions(neighborhoods);
  if (totalTransactions < 30) {
    warnings.push(
      'عدد الصفقات الاجمالي منخفض — التحليل تقريبي.',
    );
  }

  const lowConfidence = neighborhoods.filter(
    (n) => n.pricing_confidence < 40,
  );
  if (lowConfidence.length > neighborhoods.length * 0.3) {
    warnings.push(
      'نسبة كبيرة من الاحياء ذات ثقة تسعير منخفضة.',
    );
  }

  if (neighborhoods.length < 5) {
    warnings.push('عدد الاحياء المشمولة محدود — قد لا يعكس صورة السوق الكاملة.');
  }

  return warnings.length > 0 ? warnings : null;
}
