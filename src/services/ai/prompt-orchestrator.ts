/**
 * Basira AI - Prompt Orchestrator
 * المنسق الرئيسي لطبقة الذكاء الاصطناعي
 *
 * المدخل: نوع الرؤية + البيانات
 * المسار: اختيار القالب → حقن البيانات → التوليد → المعالجة اللاحقة
 *
 * MVP: قواعد + قوالب عربية (بدون LLM)
 * المستقبل: تكامل مع نماذج LLM
 */

import type { InsightType } from '@/types/database';
import type {
  GeneratedInsightInput,
  GeneratedInsightOutput,
  InsightMarketContext,
  InsightOrchestratorConfig,
} from '@/types/insights';
import { isLlmEnabled } from '@/lib/claude-client';
import {
  generateExecutiveSummaryInsight,
  type SummaryGeneratorInput,
  type NeighborhoodMarketData,
} from './generators/summary.generator';
import {
  generateInvestmentMemoInsight,
  type MemoGeneratorInput,
} from './generators/memo.generator';
import type { ComparableNeighborhood } from './templates/investment-memo';
import {
  renderNeighborhoodDiagnosis,
  generateNeighborhoodDiagnosisTitle,
  type NeighborhoodDiagnosisData,
} from './templates/neighborhood-diagnosis';
import {
  renderPricingNarrative,
  generatePricingNarrativeTitle,
  type PricingNarrativeData,
} from './templates/pricing-narrative';
import {
  renderLandAssessment,
  generateLandAssessmentTitle,
  type LandAssessmentTemplateData,
} from './templates/land-assessment';

// ============================================================================
// اعدادات المنسق — Orchestrator Config
// ============================================================================

/** الاعدادات الافتراضية */
const DEFAULT_CONFIG: InsightOrchestratorConfig = {
  // اختيار تلقائي: llm عندما يكون Anthropic مهياً، template كاحتياطي
  default_method: isLlmEnabled() ? 'llm' : 'template',
  min_data_points: 5,
  default_language: 'ar',
  engine_version: '1.0.0',
};

// ============================================================================
// التحقق — Validation
// ============================================================================

/** اخطاء التحقق */
export class InsightGenerationError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'InsightGenerationError';
  }
}

/** التحقق من صحة المدخلات */
function validateInput(input: GeneratedInsightInput): void {
  if (!input.type) {
    throw new InsightGenerationError(
      'نوع الرؤية مطلوب',
      'MISSING_TYPE',
    );
  }

  if (!input.market_context) {
    throw new InsightGenerationError(
      'سياق السوق مطلوب',
      'MISSING_CONTEXT',
    );
  }

  const validTypes: InsightType[] = [
    'executive_summary',
    'investment_memo',
    'neighborhood_diagnosis',
    'pricing_narrative',
    'feasibility_summary',
  ];

  if (!validTypes.includes(input.type)) {
    throw new InsightGenerationError(
      `نوع الرؤية غير مدعوم: ${input.type}`,
      'INVALID_TYPE',
      { valid_types: validTypes },
    );
  }
}

/** التحقق من كفاية البيانات */
function validateDataSufficiency(
  context: InsightMarketContext,
  config: InsightOrchestratorConfig,
): string[] {
  const warnings: string[] = [];

  if (context.transaction_count < config.min_data_points) {
    warnings.push(
      `عدد الصفقات (${context.transaction_count}) اقل من الحد الادنى المطلوب (${config.min_data_points}).`,
    );
  }

  if (context.scores.pricing_confidence < 30) {
    warnings.push('ثقة التسعير منخفضة جداً — النتائج تقريبية.');
  }

  return warnings;
}

// ============================================================================
// المعالجة اللاحقة — Post-Processing
// ============================================================================

/** تنظيف وتنسيق المحتوى */
function postProcessOutput(output: GeneratedInsightOutput): GeneratedInsightOutput {
  // تنظيف الاسطر الفارغة المتكررة
  const cleanContent = output.content
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // تنظيف الاقسام
  const cleanSections = output.sections.map((section) => ({
    ...section,
    content: section.content.replace(/\n{3,}/g, '\n\n').trim(),
    title: section.title.trim(),
  }));

  // تنظيف العنوان
  const cleanTitle = output.title.trim();

  return {
    ...output,
    title: cleanTitle,
    content: cleanContent,
    sections: cleanSections,
  };
}

// ============================================================================
// المنسق الرئيسي — Main Orchestrator
// ============================================================================

/**
 * generateContent — الدالة الرئيسية لتوليد المحتوى الذكي
 *
 * تتلقى نوع الرؤية والبيانات، وتوجه الى القالب والمولد المناسب
 *
 * @param type نوع الرؤية المطلوبة
 * @param data بيانات التوليد
 * @param config اعدادات المنسق (اختياري)
 * @returns مخرجات الرؤية المولدة
 */
export async function generateContent(
  type: InsightType,
  data: InsightGenerationData,
  config: InsightOrchestratorConfig = DEFAULT_CONFIG,
): Promise<GeneratedInsightOutput> {
  // 1. التحقق الاولي
  if (!data.market_context && type !== 'executive_summary') {
    throw new InsightGenerationError(
      'سياق السوق مطلوب لهذا النوع من الرؤى',
      'MISSING_CONTEXT',
    );
  }

  // 2. توجيه الى المولد المناسب
  let output: GeneratedInsightOutput;

  switch (type) {
    case 'executive_summary':
      output = await generateExecutiveSummaryContent(data, config);
      break;
    case 'investment_memo':
      output = await generateInvestmentMemoContent(data, config);
      break;
    case 'neighborhood_diagnosis':
      output = await generateNeighborhoodDiagnosisContent(data, config);
      break;
    case 'pricing_narrative':
      output = await generatePricingNarrativeContent(data, config);
      break;
    case 'feasibility_summary':
      output = await generateFeasibilitySummaryContent(data, config);
      break;
    default:
      throw new InsightGenerationError(
        `نوع الرؤية غير مدعوم: ${type}`,
        'UNSUPPORTED_TYPE',
      );
  }

  // 3. المعالجة اللاحقة
  output = postProcessOutput(output);

  // 4. اضافة تحذيرات كفاية البيانات
  if (data.market_context) {
    const sufficiencyWarnings = validateDataSufficiency(
      data.market_context,
      config,
    );
    if (sufficiencyWarnings.length > 0) {
      const existing = output.metadata.warnings ?? [];
      output = {
        ...output,
        metadata: {
          ...output.metadata,
          warnings: [...existing, ...sufficiencyWarnings],
        },
      };
    }
  }

  return output;
}

// ============================================================================
// بيانات التوليد الموحدة — Unified Generation Data
// ============================================================================

/**
 * بيانات التوليد الموحدة — تغطي جميع انواع الرؤى
 *
 * كل نوع رؤية يستخدم الحقول المناسبة له
 */
export interface InsightGenerationData {
  // --- مشترك ---
  /** سياق السوق (مطلوب لمعظم الانواع) */
  market_context?: InsightMarketContext;

  // --- ملخص تنفيذي ---
  /** اسم المدينة */
  city_name_ar?: string;
  /** تسمية الفترة */
  period_label?: string;
  /** بيانات احياء متعددة */
  neighborhoods?: NeighborhoodMarketData[];

  // --- مذكرة استثمارية ---
  /** احياء مقارنة للمذكرة */
  comparable_neighborhoods?: ComparableNeighborhood[];
  /** ملاحظات اضافية */
  additional_notes?: string;
  /** فترة الاحتفاظ */
  holding_period_months?: number;

  // --- تشخيص الحي ---
  /** بصمة رقمية */
  dna?: NeighborhoodDiagnosisData['dna'];
  /** نقاط القوة */
  strengths?: string[];
  /** نقاط الضعف */
  weaknesses?: string[];
  /** احياء مشابهة */
  comparable_areas?: NeighborhoodDiagnosisData['comparable_areas'];
  /** متوسط سعر المدينة */
  city_avg_price?: number;

  // --- تفسير التسعير ---
  /** اشارات التسعير */
  pricing_signals?: PricingNarrativeData['signals'];
  /** بيانات الاتجاه الشهري */
  monthly_trends?: PricingNarrativeData['monthly_trends'];
  /** احياء للمقارنة السعرية */
  price_comparables?: PricingNarrativeData['comparables'];

  // --- تقييم الارض ---
  /** مدخلات تقييم الارض */
  land_input?: LandAssessmentTemplateData['input'];
  /** التحليل المالي */
  financial_analysis?: LandAssessmentTemplateData['financial_analysis'];
  /** السعر العادل */
  fair_price_per_sqm?: number;
  /** التوصية */
  land_recommendation?: LandAssessmentTemplateData['recommendation'];
  /** متوسط سعر المنطقة */
  area_avg_price?: number;

  // --- تقرير ---
  /** عنوان التقرير */
  report_title?: string;
  /** وصف التقرير */
  report_description?: string;
  /** نوع التقرير */
  report_type?: string;
  /** اسم الشركة */
  company_name?: string;
}

// ============================================================================
// مولدات فرعية — Sub-Generators
// ============================================================================

async function generateExecutiveSummaryContent(
  data: InsightGenerationData,
  _config: InsightOrchestratorConfig,
): Promise<GeneratedInsightOutput> {
  if (!data.neighborhoods || data.neighborhoods.length === 0) {
    throw new InsightGenerationError(
      'بيانات الاحياء مطلوبة لتوليد الملخص التنفيذي',
      'MISSING_NEIGHBORHOODS',
    );
  }

  const input: SummaryGeneratorInput = {
    city_name_ar: data.city_name_ar ?? 'غير محدد',
    period_label: data.period_label ?? 'الفترة الحالية',
    neighborhoods: data.neighborhoods,
  };

  return generateExecutiveSummaryInsight(input);
}

async function generateInvestmentMemoContent(
  data: InsightGenerationData,
  _config: InsightOrchestratorConfig,
): Promise<GeneratedInsightOutput> {
  if (!data.market_context) {
    throw new InsightGenerationError(
      'سياق السوق مطلوب لتوليد المذكرة الاستثمارية',
      'MISSING_CONTEXT',
    );
  }

  const input: MemoGeneratorInput = {
    market_context: data.market_context,
    comparable_neighborhoods: data.comparable_neighborhoods,
    additional_notes: data.additional_notes,
    holding_period_months: data.holding_period_months,
  };

  return generateInvestmentMemoInsight(input);
}

async function generateNeighborhoodDiagnosisContent(
  data: InsightGenerationData,
  _config: InsightOrchestratorConfig,
): Promise<GeneratedInsightOutput> {
  if (!data.market_context) {
    throw new InsightGenerationError(
      'سياق السوق مطلوب لتشخيص الحي',
      'MISSING_CONTEXT',
    );
  }

  const diagnosisData: NeighborhoodDiagnosisData = {
    market_context: data.market_context,
    dna: data.dna ?? {
      area_type: 'residential',
      area_type_ar: 'سكنية',
      density: 'medium',
      maturity: 'developing',
      trend_direction: 'stable',
    },
    strengths: data.strengths ?? [],
    weaknesses: data.weaknesses ?? [],
    comparable_areas: data.comparable_areas,
    city_avg_price: data.city_avg_price ?? data.market_context.avg_price,
  };

  const startTime = performance.now();
  const sections = renderNeighborhoodDiagnosis(diagnosisData);
  const title = generateNeighborhoodDiagnosisTitle(diagnosisData);
  const endTime = performance.now();

  const content = sections
    .map((s) => `## ${s.title}\n\n${s.content}`)
    .join('\n\n---\n\n');

  return {
    title,
    content,
    sections,
    metadata: {
      generation_method: 'template',
      template_id: 'neighborhood-diagnosis-v1',
      model_id: null,
      engine_version: '1.0.0',
      generation_time_ms: Math.round(endTime - startTime),
      data_points_count: 1,
      data_period: { from: new Date().toISOString(), to: new Date().toISOString() },
      confidence_score: data.market_context.scores.pricing_confidence,
      warnings: null,
    },
  };
}

async function generatePricingNarrativeContent(
  data: InsightGenerationData,
  _config: InsightOrchestratorConfig,
): Promise<GeneratedInsightOutput> {
  if (!data.market_context) {
    throw new InsightGenerationError(
      'سياق السوق مطلوب لتفسير التسعير',
      'MISSING_CONTEXT',
    );
  }

  const narrativeData: PricingNarrativeData = {
    market_context: data.market_context,
    signals: data.pricing_signals ?? [],
    monthly_trends: data.monthly_trends ?? [],
    comparables: data.price_comparables,
    city_avg_price: data.city_avg_price ?? data.market_context.avg_price,
  };

  const startTime = performance.now();
  const sections = renderPricingNarrative(narrativeData);
  const title = generatePricingNarrativeTitle(narrativeData);
  const endTime = performance.now();

  const content = sections
    .map((s) => `## ${s.title}\n\n${s.content}`)
    .join('\n\n---\n\n');

  return {
    title,
    content,
    sections,
    metadata: {
      generation_method: 'template',
      template_id: 'pricing-narrative-v1',
      model_id: null,
      engine_version: '1.0.0',
      generation_time_ms: Math.round(endTime - startTime),
      data_points_count: 1 + (data.monthly_trends?.length ?? 0),
      data_period: { from: new Date().toISOString(), to: new Date().toISOString() },
      confidence_score: data.market_context.scores.pricing_confidence,
      warnings: null,
    },
  };
}

async function generateFeasibilitySummaryContent(
  data: InsightGenerationData,
  _config: InsightOrchestratorConfig,
): Promise<GeneratedInsightOutput> {
  if (!data.market_context) {
    throw new InsightGenerationError(
      'سياق السوق مطلوب لتقييم الجدوى',
      'MISSING_CONTEXT',
    );
  }

  if (!data.land_input) {
    throw new InsightGenerationError(
      'بيانات الارض مطلوبة لتقييم الجدوى',
      'MISSING_LAND_INPUT',
    );
  }

  const assessmentData: LandAssessmentTemplateData = {
    market_context: data.market_context,
    input: data.land_input,
    financial_analysis: data.financial_analysis ?? null,
    fair_price_per_sqm: data.fair_price_per_sqm ?? data.market_context.avg_price,
    recommendation: data.land_recommendation ?? 'hold',
    area_avg_price: data.area_avg_price ?? data.market_context.avg_price,
  };

  const startTime = performance.now();
  const sections = renderLandAssessment(assessmentData);
  const title = generateLandAssessmentTitle(assessmentData);
  const endTime = performance.now();

  const content = sections
    .map((s) => `## ${s.title}\n\n${s.content}`)
    .join('\n\n---\n\n');

  return {
    title,
    content,
    sections,
    metadata: {
      generation_method: 'template',
      template_id: 'land-assessment-v1',
      model_id: null,
      engine_version: '1.0.0',
      generation_time_ms: Math.round(endTime - startTime),
      data_points_count: 1,
      data_period: { from: new Date().toISOString(), to: new Date().toISOString() },
      confidence_score: data.market_context.scores.pricing_confidence,
      warnings: null,
    },
  };
}

// ============================================================================
// تصدير مساعد — Convenience Export
// ============================================================================

/** الانواع المدعومة */
export const SUPPORTED_INSIGHT_TYPES: InsightType[] = [
  'executive_summary',
  'investment_memo',
  'neighborhood_diagnosis',
  'pricing_narrative',
  'feasibility_summary',
];

/** التحقق مما اذا كان النوع مدعوماً */
export function isSupportedType(type: string): type is InsightType {
  return SUPPORTED_INSIGHT_TYPES.includes(type as InsightType);
}
