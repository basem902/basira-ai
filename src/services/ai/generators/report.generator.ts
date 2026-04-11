/**
 * Basira AI - Report Generator
 * مولد التقارير الشاملة
 *
 * يأخذ اعدادات التقرير ويولد تقريراً كاملاً بعدة اقسام
 * يستخدم عدة قوالب ويجمعها في تقرير واحد مع فهرس المحتويات
 */

import type {
  GeneratedInsightOutput,
  InsightMetadata,
  GeneratedInsightSection,
} from '@/types/insights';
import type { ReportType } from '@/types/database';
import { MARKET_PHASE_LABELS } from '@/types/scoring';
import { REPORT_TYPE_LABELS } from '@/types/reports';
import { isLlmEnabled, generateText } from '@/lib/claude-client';
import {
  renderReportSections,
  type AnySectionInput,
} from '../templates/report-section';
import type { NeighborhoodMarketData } from './summary.generator';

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
    console.error('[report.generator] LLM failed, falling back to template:', err);
    return null;
  }
}

// ============================================================================
// مدخلات المولد — Generator Input
// ============================================================================

/** اعدادات التقرير */
export interface ReportGeneratorInput {
  /** عنوان التقرير */
  title: string;
  /** وصف التقرير */
  description?: string;
  /** نوع التقرير */
  report_type: ReportType;
  /** اسم المدينة بالعربية */
  city_name_ar: string;
  /** تسمية الفترة الزمنية */
  period_label: string;
  /** بيانات الاحياء */
  neighborhoods: NeighborhoodMarketData[];
  /** معرفات الاحياء المستهدفة (اختياري — لتقرير حي معين) */
  target_neighborhood_ids?: string[];
  /** اقسام اضافية مخصصة */
  custom_sections?: AnySectionInput[];
  /** اسم الشركة */
  company_name?: string;
}

// ============================================================================
// منشئ الاقسام — Section Builders
// ============================================================================

/** توليد صفحة الغلاف */
function buildCoverSection(input: ReportGeneratorInput): GeneratedInsightSection {
  const today = new Date().toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const typeLabel = REPORT_TYPE_LABELS[input.report_type] ?? input.report_type;

  const content = [
    input.title,
    '',
    `النوع: ${typeLabel}`,
    `التاريخ: ${today}`,
    `الفترة: ${input.period_label}`,
    `المدينة: ${input.city_name_ar}`,
  ];

  if (input.company_name) {
    content.push(`اعداد: ${input.company_name}`);
  }

  if (input.description) {
    content.push('');
    content.push(input.description);
  }

  return {
    key: 'cover',
    title: 'الغلاف',
    content: content.join('\n'),
    sort_order: 0,
  };
}

/** توليد فهرس المحتويات */
function buildTableOfContents(
  sections: GeneratedInsightSection[],
): GeneratedInsightSection {
  const lines = ['فهرس المحتويات:', ''];

  let index = 1;
  for (const section of sections) {
    if (section.key === 'cover' || section.key === 'toc') continue;
    lines.push(`${index}. ${section.title}`);
    index++;
  }

  return {
    key: 'toc',
    title: 'فهرس المحتويات',
    content: lines.join('\n'),
    sort_order: 1,
  };
}

/** توليد ملخص تنفيذي مختصر */
function buildSummarySection(
  input: ReportGeneratorInput,
): GeneratedInsightSection {
  const neighborhoods = getTargetNeighborhoods(input);
  const totalTransactions = neighborhoods.reduce(
    (sum, n) => sum + n.transaction_count,
    0,
  );
  const weightedAvg = calcWeightedAvgPrice(neighborhoods);
  const weightedChange = calcWeightedPriceChange(neighborhoods);
  const formatNum = (v: number) =>
    new Intl.NumberFormat('ar-SA').format(Math.round(v));

  const dir = weightedChange > 0 ? 'ارتفاع' : weightedChange < 0 ? 'انخفاض' : 'استقرار';

  const content = [
    `يغطي هذا التقرير ${neighborhoods.length} حي في ${input.city_name_ar} خلال فترة ${input.period_label}.`,
    '',
    'النقاط الرئيسية:',
    `- اجمالي الصفقات: ${formatNum(totalTransactions)}`,
    `- متوسط السعر: ${formatNum(weightedAvg)} ريال/م²`,
    `- اتجاه الاسعار: ${dir} بنسبة ${Math.abs(weightedChange).toFixed(1)}%`,
    `- عدد الاحياء المشمولة: ${neighborhoods.length}`,
  ].join('\n');

  return {
    key: 'executive_summary',
    title: 'ملخص تنفيذي',
    content,
    sort_order: 2,
  };
}

/** توليد قسم تصنيف الاحياء */
function buildNeighborhoodRankingSection(
  input: ReportGeneratorInput,
): GeneratedInsightSection {
  const neighborhoods = getTargetNeighborhoods(input);
  const sorted = [...neighborhoods].sort(
    (a, b) => b.overall_score - a.overall_score,
  );
  const formatNum = (v: number) =>
    new Intl.NumberFormat('ar-SA').format(Math.round(v));

  const lines = ['تصنيف الاحياء حسب الدرجة الكلية:', ''];

  sorted.forEach((n, i) => {
    const phaseLabel = MARKET_PHASE_LABELS[n.market_phase] ?? n.market_phase;
    lines.push(
      `${i + 1}. ${n.name_ar} — الدرجة: ${n.overall_score} | المرحلة: ${phaseLabel} | السعر: ${formatNum(n.avg_price)} ريال/م²`,
    );
  });

  return {
    key: 'neighborhood_ranking',
    title: 'تصنيف الاحياء',
    content: lines.join('\n'),
    sort_order: 3,
  };
}

/** توليد قسم توزيع المراحل */
function buildPhaseDistributionSection(
  input: ReportGeneratorInput,
): GeneratedInsightSection {
  const neighborhoods = getTargetNeighborhoods(input);
  const phaseCounts: Record<string, number> = {};

  for (const n of neighborhoods) {
    phaseCounts[n.market_phase] = (phaseCounts[n.market_phase] ?? 0) + 1;
  }

  const total = neighborhoods.length;
  const lines = ['توزيع مراحل السوق:', ''];

  for (const [phase, count] of Object.entries(phaseCounts)) {
    const phaseLabel = MARKET_PHASE_LABELS[phase as keyof typeof MARKET_PHASE_LABELS] ?? phase;
    const pct = total > 0 ? ((count / total) * 100).toFixed(0) : '0';
    lines.push(`- ${phaseLabel}: ${count} حي (${pct}%)`);
  }

  return {
    key: 'phase_distribution',
    title: 'توزيع مراحل السوق',
    content: lines.join('\n'),
    sort_order: 4,
  };
}

/** توليد قسم تحليل الاسعار */
function buildPriceAnalysisSection(
  input: ReportGeneratorInput,
): GeneratedInsightSection {
  const neighborhoods = getTargetNeighborhoods(input);
  const formatNum = (v: number) =>
    new Intl.NumberFormat('ar-SA').format(Math.round(v));

  const prices = neighborhoods.map((n) => n.avg_price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const avgPrice = calcWeightedAvgPrice(neighborhoods);

  const cheapest = neighborhoods.find((n) => n.avg_price === minPrice);
  const priciest = neighborhoods.find((n) => n.avg_price === maxPrice);

  const lines = [
    'تحليل حركة الاسعار:',
    '',
    `- ادنى سعر: ${formatNum(minPrice)} ريال/م² (${cheapest?.name_ar ?? '-'})`,
    `- اعلى سعر: ${formatNum(maxPrice)} ريال/م² (${priciest?.name_ar ?? '-'})`,
    `- المتوسط المرجح: ${formatNum(avgPrice)} ريال/م²`,
    `- الفارق السعري: ${formatNum(maxPrice - minPrice)} ريال/م²`,
    '',
  ];

  // الاحياء الاكثر ارتفاعاً
  const topGainers = [...neighborhoods]
    .sort((a, b) => b.price_change_pct - a.price_change_pct)
    .slice(0, 3);

  if (topGainers.length > 0) {
    lines.push('الاحياء الاكثر ارتفاعاً في السعر:');
    for (const n of topGainers) {
      lines.push(`  - ${n.name_ar}: ${n.price_change_pct > 0 ? '+' : ''}${n.price_change_pct.toFixed(1)}%`);
    }
  }

  return {
    key: 'price_analysis',
    title: 'تحليل الاسعار',
    content: lines.join('\n'),
    sort_order: 5,
  };
}

/** توليد قسم المخاطر والفرص */
function buildRiskOpportunitySection(
  input: ReportGeneratorInput,
): GeneratedInsightSection {
  const neighborhoods = getTargetNeighborhoods(input);

  const opportunities = neighborhoods
    .filter((n) => n.opportunity_score >= 65)
    .sort((a, b) => b.opportunity_score - a.opportunity_score);

  const risks = neighborhoods
    .filter((n) => n.risk_score >= 60)
    .sort((a, b) => b.risk_score - a.risk_score);

  const lines: string[] = [];

  lines.push('الفرص:');
  if (opportunities.length > 0) {
    for (const n of opportunities.slice(0, 5)) {
      lines.push(`  + ${n.name_ar} — درجة الفرصة: ${n.opportunity_score}`);
    }
  } else {
    lines.push('  لم تُرصد فرص بارزة في الفترة الحالية.');
  }

  lines.push('');
  lines.push('المخاطر:');
  if (risks.length > 0) {
    for (const n of risks.slice(0, 5)) {
      lines.push(`  - ${n.name_ar} — درجة المخاطر: ${n.risk_score}`);
    }
  } else {
    lines.push('  لم تُرصد مخاطر مرتفعة في الفترة الحالية.');
  }

  return {
    key: 'risks_opportunities',
    title: 'المخاطر والفرص',
    content: lines.join('\n'),
    sort_order: 6,
  };
}

/** توليد قسم التوصيات */
function buildRecommendationsSection(
  input: ReportGeneratorInput,
): GeneratedInsightSection {
  const neighborhoods = getTargetNeighborhoods(input);
  const recommendations: string[] = [];

  // توصيات بناءً على تحليل البيانات
  const earlyOpps = neighborhoods.filter(
    (n) => n.market_phase === 'early_opportunity',
  );
  if (earlyOpps.length > 0) {
    const names = earlyOpps.map((n) => n.name_ar).join('، ');
    recommendations.push(`دراسة فرص الاستثمار المبكر في: ${names}.`);
  }

  const overheated = neighborhoods.filter(
    (n) => n.market_phase === 'overheated',
  );
  if (overheated.length > 0) {
    const names = overheated.map((n) => n.name_ar).join('، ');
    recommendations.push(`توخي الحذر في: ${names} لارتفاع مؤشرات الحمو.`);
  }

  const highScore = neighborhoods.filter((n) => n.overall_score >= 75);
  if (highScore.length > 0) {
    const names = highScore
      .slice(0, 3)
      .map((n) => n.name_ar)
      .join('، ');
    recommendations.push(`التركيز على الاحياء عالية التقييم: ${names}.`);
  }

  if (recommendations.length === 0) {
    recommendations.push('مواصلة المراقبة وانتظار فرص افضل.');
  }

  recommendations.push('التحقق الميداني قبل اتخاذ اي قرار استثماري.');

  const content = [
    'التوصيات:',
    '',
    ...recommendations.map((r, i) => `${i + 1}. ${r}`),
  ].join('\n');

  return {
    key: 'recommendations',
    title: 'التوصيات',
    content,
    sort_order: 7,
  };
}

/** توليد تذييل التقرير */
function buildDisclaimerSection(): GeneratedInsightSection {
  return {
    key: 'disclaimer',
    title: 'اخلاء المسؤولية',
    content: [
      'هذا التقرير مُعد لأغراض معلوماتية فقط ولا يشكل نصيحة استثمارية او مالية.',
      'البيانات والتحليلات مبنية على معلومات متاحة وقد لا تعكس الصورة الكاملة للسوق.',
      'يُنصح باستشارة متخصصين مؤهلين قبل اتخاذ اي قرارات استثمارية.',
      '',
      'تم اعداد هذا التقرير بواسطة منصة بصيرة للاستخبارات العقارية.',
    ].join('\n'),
    sort_order: 99,
  };
}

// ============================================================================
// مساعدات — Helpers
// ============================================================================

function getTargetNeighborhoods(
  input: ReportGeneratorInput,
): NeighborhoodMarketData[] {
  if (
    input.target_neighborhood_ids &&
    input.target_neighborhood_ids.length > 0
  ) {
    return input.neighborhoods.filter((n) =>
      input.target_neighborhood_ids!.includes(n.neighborhood_id),
    );
  }
  return input.neighborhoods;
}

function calcWeightedAvgPrice(neighborhoods: NeighborhoodMarketData[]): number {
  const total = neighborhoods.reduce((s, n) => s + n.transaction_count, 0);
  if (total === 0) return 0;
  return (
    neighborhoods.reduce(
      (s, n) => s + n.avg_price * n.transaction_count,
      0,
    ) / total
  );
}

function calcWeightedPriceChange(
  neighborhoods: NeighborhoodMarketData[],
): number {
  const total = neighborhoods.reduce((s, n) => s + n.transaction_count, 0);
  if (total === 0) return 0;
  return (
    neighborhoods.reduce(
      (s, n) => s + n.price_change_pct * n.transaction_count,
      0,
    ) / total
  );
}

// ============================================================================
// المولد الرئيسي — Main Generator
// ============================================================================

/**
 * توليد تقرير شامل
 *
 * يستخدم القوالب كأساس ثم يُعزز بمخرجات LLM عند توفر ANTHROPIC_API_KEY.
 *
 * @param input اعدادات التقرير
 * @returns مخرجات الرؤية المولدة
 */
export async function generateReportInsight(
  input: ReportGeneratorInput,
): Promise<GeneratedInsightOutput> {
  const startTime = performance.now();

  // بناء الاقسام الاساسية
  const coreSections: GeneratedInsightSection[] = [
    buildCoverSection(input),
    buildSummarySection(input),
    buildNeighborhoodRankingSection(input),
    buildPhaseDistributionSection(input),
    buildPriceAnalysisSection(input),
    buildRiskOpportunitySection(input),
    buildRecommendationsSection(input),
  ];

  // اضافة الاقسام المخصصة
  if (input.custom_sections && input.custom_sections.length > 0) {
    const customRendered = renderReportSections(input.custom_sections);
    // اعادة ترقيم الاقسام المخصصة
    let nextOrder = 8;
    for (const section of customRendered) {
      section.sort_order = nextOrder++;
      coreSections.push(section);
    }
  }

  // اضافة اخلاء المسؤولية
  coreSections.push(buildDisclaimerSection());

  // توليد فهرس المحتويات (بعد تجميع كل الاقسام)
  const toc = buildTableOfContents(coreSections);

  // تجميع الكل وترتيبه
  const allSections = [coreSections[0], toc, ...coreSections.slice(1)];
  allSections.sort((a, b) => a.sort_order - b.sort_order);

  // تجميع المحتوى من القالب
  let content = allSections
    .map((s) => {
      if (s.key === 'cover') return s.content;
      return `## ${s.title}\n\n${s.content}`;
    })
    .join('\n\n---\n\n');

  const neighborhoods = getTargetNeighborhoods(input);

  // محاولة تعزيز المحتوى السردي عبر LLM
  let llmContent: string | null = null;
  if (isLlmEnabled()) {
    const systemPrompt =
      'أنت محلل عقاري خبير في السوق السعودي. اكتب تقريراً احترافياً باللغة العربية الفصحى، بنبرة رسمية ومنظمة، مع الحفاظ على الأرقام بدون اختلاق. احتفظ ببنية الاقسام.';
    const totalTx = neighborhoods.reduce((s, n) => s + n.transaction_count, 0);
    const userPrompt = [
      `اكتب تقريراً من نوع "${input.report_type}" بعنوان "${input.title}" لمدينة ${input.city_name_ar} خلال ${input.period_label}.`,
      '',
      'البيانات الرئيسية:',
      `- عدد الاحياء المشمولة: ${neighborhoods.length}`,
      `- اجمالي الصفقات: ${totalTx}`,
      '',
      'الاحياء الاعلى تقييماً:',
      ...[...neighborhoods]
        .sort((a, b) => b.overall_score - a.overall_score)
        .slice(0, 5)
        .map(
          (n) =>
            `- ${n.name_ar}: الدرجة ${n.overall_score}/100 | ${n.market_phase} | ${Math.round(n.avg_price)} ريال/م²`,
        ),
      '',
      'اكتب محتوى التقرير بصيغة Markdown مع العناوين التالية (## للعنوان): ملخص تنفيذي، تصنيف الاحياء، توزيع مراحل السوق، تحليل الاسعار، المخاطر والفرص، التوصيات. احرص على ان يكون كل قسم 2-4 فقرات.',
    ].join('\n');

    llmContent = await tryLlm(userPrompt, systemPrompt);
    if (llmContent) {
      // احتفظ بالغلاف وفهرس المحتويات من القالب، ثم استبدل الباقي بمخرجات LLM
      const coverSec = allSections.find((s) => s.key === 'cover');
      const tocSec = allSections.find((s) => s.key === 'toc');
      const disclaimerSec = allSections.find((s) => s.key === 'disclaimer');
      const parts: string[] = [];
      if (coverSec) parts.push(coverSec.content);
      if (tocSec) parts.push(`## ${tocSec.title}\n\n${tocSec.content}`);
      parts.push(llmContent.trim());
      if (disclaimerSec) parts.push(`## ${disclaimerSec.title}\n\n${disclaimerSec.content}`);
      content = parts.join('\n\n---\n\n');
    }
  }

  const endTime = performance.now();

  const metadata: InsightMetadata = {
    generation_method: llmContent ? 'llm' : 'template',
    template_id: `report-${input.report_type}-v1`,
    model_id: llmContent ? 'claude-sonnet-4-5' : null,
    engine_version: '1.0.0',
    generation_time_ms: Math.round(endTime - startTime),
    data_points_count: neighborhoods.length,
    data_period: {
      from: new Date().toISOString(),
      to: new Date().toISOString(),
    },
    confidence_score: calcReportConfidence(neighborhoods),
    warnings: generateReportWarnings(neighborhoods),
  };

  return {
    title: input.title,
    content,
    sections: allSections,
    metadata,
  };
}

/** حساب ثقة التقرير */
function calcReportConfidence(
  neighborhoods: NeighborhoodMarketData[],
): number {
  if (neighborhoods.length === 0) return 0;

  const avgConfidence =
    neighborhoods.reduce((s, n) => s + n.pricing_confidence, 0) /
    neighborhoods.length;
  const totalTx = neighborhoods.reduce(
    (s, n) => s + n.transaction_count,
    0,
  );

  let score = avgConfidence;
  if (totalTx >= 100) score = Math.min(100, score + 10);
  else if (totalTx < 30) score = Math.max(0, score - 10);

  if (neighborhoods.length >= 10) score = Math.min(100, score + 5);
  else if (neighborhoods.length < 5) score = Math.max(0, score - 10);

  return Math.round(score);
}

/** توليد تحذيرات التقرير */
function generateReportWarnings(
  neighborhoods: NeighborhoodMarketData[],
): string[] | null {
  const warnings: string[] = [];

  if (neighborhoods.length === 0) {
    warnings.push('لا توجد بيانات احياء — التقرير فارغ.');
    return warnings;
  }

  const totalTx = neighborhoods.reduce(
    (s, n) => s + n.transaction_count,
    0,
  );
  if (totalTx < 30) {
    warnings.push('اجمالي الصفقات منخفض — التقرير تقريبي.');
  }

  const lowConf = neighborhoods.filter((n) => n.pricing_confidence < 40);
  if (lowConf.length > neighborhoods.length * 0.3) {
    warnings.push('نسبة كبيرة من الاحياء ذات ثقة تسعير منخفضة.');
  }

  return warnings.length > 0 ? warnings : null;
}
