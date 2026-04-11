/**
 * Basira AI - Land Assessment Template
 * قالب تقييم جدوى الارض
 *
 * يولد تقريراً فنياً لتقييم جدوى الاستحواذ على ارض
 * يتضمن: الموقع، المساحة، التنظيم، امكانية التطوير، التوقعات المالية
 */

import type {
  InsightTemplate,
  InsightTemplateSection,
  InsightMarketContext,
  GeneratedInsightSection,
} from '@/types/insights';
import type { LandAssessmentInput, LandFinancialAnalysis } from '@/types/reports';
import type { ScoringOutput } from '@/types/scoring';
import type { MarketPhase } from '@/types/database';
import { MARKET_PHASE_LABELS } from '@/types/scoring';

// ============================================================================
// بيانات التقييم — Assessment Data
// ============================================================================

/** بيانات قالب تقييم الارض */
export interface LandAssessmentTemplateData {
  /** سياق السوق */
  market_context: InsightMarketContext;
  /** مدخلات التقييم */
  input: LandAssessmentInput;
  /** التحليل المالي (اذا توفرت البيانات) */
  financial_analysis: LandFinancialAnalysis | null;
  /** السعر العادل المقدر لكل متر مربع */
  fair_price_per_sqm: number;
  /** التوصية */
  recommendation: 'buy' | 'negotiate' | 'avoid' | 'hold';
  /** متوسط سعر المنطقة */
  area_avg_price: number;
}

/** تسميات التوصيات */
const RECOMMENDATION_LABELS: Record<string, string> = {
  buy: 'شراء',
  negotiate: 'تفاوض',
  avoid: 'تجنب',
  hold: 'انتظار',
};

// ============================================================================
// القالب — Template Definition
// ============================================================================

const TEMPLATE_SECTIONS: InsightTemplateSection[] = [
  {
    key: 'location_overview',
    title_ar: 'نظرة عامة على الموقع',
    template: `{{location_details}}`,
    sort_order: 1,
    required: true,
  },
  {
    key: 'land_specifications',
    title_ar: 'مواصفات الارض',
    template: `{{land_specs}}`,
    sort_order: 2,
    required: true,
  },
  {
    key: 'zoning_development',
    title_ar: 'التنظيم وامكانية التطوير',
    template: `{{zoning_details}}`,
    sort_order: 3,
    required: true,
  },
  {
    key: 'financial_projections',
    title_ar: 'التوقعات المالية',
    template: `{{financials}}`,
    sort_order: 4,
    required: false,
  },
  {
    key: 'market_assessment',
    title_ar: 'تقييم السوق',
    template: `{{market_details}}`,
    sort_order: 5,
    required: true,
  },
  {
    key: 'final_verdict',
    title_ar: 'الحكم النهائي',
    template: `{{verdict}}`,
    sort_order: 6,
    required: true,
  },
];

export const LAND_ASSESSMENT_TEMPLATE: InsightTemplate = {
  id: 'land-assessment-v1',
  type: 'feasibility_summary',
  name_ar: 'تقييم جدوى الارض',
  sections: TEMPLATE_SECTIONS,
  required_variables: [
    'neighborhood_name_ar',
    'city_name_ar',
    'area_sqm',
    'scores',
    'market_phase',
  ],
  version: '1.0.0',
};

// ============================================================================
// مساعدات — Helpers
// ============================================================================

function formatNumber(value: number): string {
  return new Intl.NumberFormat('ar-SA').format(Math.round(value));
}

function formatCurrency(value: number): string {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(2)} مليار ريال`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)} مليون ريال`;
  }
  return `${formatNumber(value)} ريال`;
}

// ============================================================================
// توليد الاقسام — Section Generators
// ============================================================================

function generateLocationSection(
  data: LandAssessmentTemplateData,
): GeneratedInsightSection {
  const ctx = data.market_context;
  const input = data.input;
  const phaseLabel = MARKET_PHASE_LABELS[ctx.market_phase] ?? ctx.market_phase;

  const content = [
    `تقييم جدوى ارض — ${input.title}`,
    '',
    `الموقع: حي ${ctx.neighborhood_name_ar}، ${ctx.city_name_ar}`,
    `مرحلة السوق في المنطقة: ${phaseLabel}`,
    `الدرجة الكلية للحي: ${ctx.scores.overall_score}/100`,
    '',
    `يقع الموقع المستهدف في حي ${ctx.neighborhood_name_ar} الذي يتميز ${ctx.scores.overall_score >= 65 ? 'بأداء سوقي جيد' : ctx.scores.overall_score >= 45 ? 'بأداء سوقي متوسط' : 'بأداء سوقي ضعيف'}. متوسط سعر المتر المربع في المنطقة يبلغ ${formatNumber(ctx.avg_price)} ريال.`,
  ].join('\n');

  return { key: 'location_overview', title: 'نظرة عامة على الموقع', content, sort_order: 1 };
}

function generateSpecificationsSection(
  data: LandAssessmentTemplateData,
): GeneratedInsightSection {
  const input = data.input;

  const lines = [
    'مواصفات الارض:',
    '',
    `- المساحة: ${formatNumber(input.area_sqm)} م²`,
  ];

  if (input.asking_price) {
    lines.push(`- السعر المطلوب: ${formatCurrency(input.asking_price)}`);
    lines.push(`- سعر المتر المطلوب: ${formatNumber(input.asking_price / input.area_sqm)} ريال/م²`);
  }

  if (input.proposed_use) {
    lines.push(`- الاستخدام المقترح: ${input.proposed_use}`);
  }

  if (input.building_ratio) {
    lines.push(`- نسبة البناء المسموحة: ${(input.building_ratio * 100).toFixed(0)}%`);
    lines.push(`- المساحة القابلة للبناء: ${formatNumber(input.area_sqm * input.building_ratio)} م²`);
  }

  if (input.max_floors) {
    lines.push(`- عدد الادوار المسموحة: ${input.max_floors}`);
  }

  if (input.proposed_units) {
    lines.push(`- عدد الوحدات المقترحة: ${input.proposed_units}`);
  }

  // مقارنة السعر مع المنطقة
  if (input.asking_price) {
    const askingPerSqm = input.asking_price / input.area_sqm;
    const diff = ((askingPerSqm - data.fair_price_per_sqm) / data.fair_price_per_sqm) * 100;

    lines.push('');
    if (diff > 10) {
      lines.push(`السعر المطلوب اعلى من القيمة العادلة المقدرة بنسبة ${diff.toFixed(0)}% — يوصى بالتفاوض.`);
    } else if (diff < -10) {
      lines.push(`السعر المطلوب اقل من القيمة العادلة المقدرة بنسبة ${Math.abs(diff).toFixed(0)}% — فرصة سعرية جيدة.`);
    } else {
      lines.push('السعر المطلوب قريب من القيمة العادلة المقدرة.');
    }
  }

  return {
    key: 'land_specifications',
    title: 'مواصفات الارض',
    content: lines.join('\n'),
    sort_order: 2,
  };
}

function generateZoningSection(
  data: LandAssessmentTemplateData,
): GeneratedInsightSection {
  const input = data.input;

  const lines = ['تقييم التنظيم وامكانية التطوير:', ''];

  if (input.building_ratio && input.max_floors) {
    const totalBuildableArea = input.area_sqm * input.building_ratio * input.max_floors;
    lines.push(`- اجمالي المساحة القابلة للبناء: ${formatNumber(totalBuildableArea)} م²`);
    lines.push(`- كفاءة الاستغلال: ${((totalBuildableArea / input.area_sqm) * 100).toFixed(0)}%`);
    lines.push('');

    if (totalBuildableArea / input.area_sqm > 2) {
      lines.push('كفاءة الاستغلال عالية مما يزيد من الجدوى الاقتصادية للمشروع.');
    } else if (totalBuildableArea / input.area_sqm > 1) {
      lines.push('كفاءة الاستغلال معقولة وقابلة للتطوير.');
    } else {
      lines.push('كفاءة الاستغلال منخفضة قد تحد من العائد الاقتصادي.');
    }
  }

  if (input.proposed_use) {
    lines.push('');
    lines.push(`الاستخدام المقترح "${input.proposed_use}" ${data.market_context.scores.opportunity_score >= 60 ? 'يتوافق مع الفرص المتاحة في المنطقة.' : 'يتطلب دراسة اعمق للجدوى.'}`);
  }

  if (input.notes) {
    lines.push('');
    lines.push(`ملاحظات: ${input.notes}`);
  }

  return {
    key: 'zoning_development',
    title: 'التنظيم وامكانية التطوير',
    content: lines.join('\n'),
    sort_order: 3,
  };
}

function generateFinancialSection(
  data: LandAssessmentTemplateData,
): GeneratedInsightSection | null {
  const fa = data.financial_analysis;
  if (!fa) return null;

  const lines = [
    'التوقعات المالية:',
    '',
    `- تكلفة الارض: ${formatCurrency(fa.land_cost)}`,
    `- تكلفة البناء المتوقعة: ${formatCurrency(fa.construction_cost)}`,
    `- التكلفة الاجمالية: ${formatCurrency(fa.total_cost)}`,
    '',
    `- الايرادات المتوقعة: ${formatCurrency(fa.expected_revenue)}`,
    `- صافي الربح المتوقع: ${formatCurrency(fa.net_profit)}`,
    `- العائد على الاستثمار: ${fa.roi_pct.toFixed(1)}%`,
    `- فترة الاسترداد: ${fa.payback_period_months} شهر`,
    '',
    `- سعر البيع المتوقع: ${formatNumber(fa.expected_sale_price_per_sqm)} ريال/م²`,
    '',
  ];

  if (fa.roi_pct >= 20) {
    lines.push('العائد المتوقع ممتاز ويتفوق على متوسط السوق بفارق واضح.');
  } else if (fa.roi_pct >= 12) {
    lines.push('العائد المتوقع جيد ومتوافق مع معايير السوق.');
  } else if (fa.roi_pct >= 5) {
    lines.push('العائد المتوقع مقبول ولكنه محدود — يُنصح بمقارنة الفرصة مع بدائل.');
  } else {
    lines.push('العائد المتوقع ضعيف — الفرصة غير جاذبة من الناحية المالية.');
  }

  return {
    key: 'financial_projections',
    title: 'التوقعات المالية',
    content: lines.join('\n'),
    sort_order: 4,
  };
}

function generateMarketSection(
  data: LandAssessmentTemplateData,
): GeneratedInsightSection {
  const ctx = data.market_context;
  const s = ctx.scores;

  const lines = [
    'تقييم بيئة السوق:',
    '',
    `- الدرجة الكلية للحي: ${s.overall_score}/100`,
    `- درجة الفرصة: ${s.opportunity_score}/100`,
    `- درجة المخاطر: ${s.risk_score}/100`,
    `- درجة السيولة: ${s.liquidity_score}/100`,
    `- درجة الزخم: ${s.momentum_score}/100`,
    '',
    `- متوسط سعر المنطقة: ${formatNumber(data.area_avg_price)} ريال/م²`,
    `- القيمة العادلة المقدرة: ${formatNumber(data.fair_price_per_sqm)} ريال/م²`,
    '',
  ];

  if (s.momentum_score >= 65) {
    lines.push('الزخم الايجابي في المنطقة يدعم احتمالية ارتفاع القيمة مستقبلاً.');
  }

  if (s.risk_score >= 60) {
    lines.push('ارتفاع مؤشر المخاطر يتطلب حذراً في تقدير العوائد.');
  }

  if (s.liquidity_score < 40) {
    lines.push('انخفاض السيولة قد يؤثر على سرعة تصريف الوحدات المطورة.');
  }

  return {
    key: 'market_assessment',
    title: 'تقييم السوق',
    content: lines.join('\n'),
    sort_order: 5,
  };
}

function generateVerdictSection(
  data: LandAssessmentTemplateData,
): GeneratedInsightSection {
  const recLabel = RECOMMENDATION_LABELS[data.recommendation] ?? data.recommendation;
  const ctx = data.market_context;

  const lines = [`التوصية: ${recLabel}`, ''];

  switch (data.recommendation) {
    case 'buy':
      lines.push(
        `الارض في حي ${ctx.neighborhood_name_ar} تمثل فرصة جيدة مدعومة ببيئة سوقية مواتية وتقييم معقول. يُنصح بالمضي في عملية الاستحواذ مع اجراء الفحوصات القانونية والفنية اللازمة.`,
      );
      break;
    case 'negotiate':
      lines.push(
        `الموقع واعد ولكن السعر المطلوب يتطلب تفاوضاً. يُنصح بالتفاوض للوصول الى سعر اقرب للقيمة العادلة المقدرة (${formatNumber(data.fair_price_per_sqm)} ريال/م²).`,
      );
      break;
    case 'hold':
      lines.push(
        `الظروف الحالية لا تدعم قرار شراء فوري. يُنصح بالانتظار ومراقبة تطور المؤشرات في المنطقة.`,
      );
      break;
    case 'avoid':
      lines.push(
        `الفرصة لا تحقق معايير الجدوى الاقتصادية المطلوبة. المخاطر مرتفعة والعوائد المتوقعة غير مجزية. يُنصح بالبحث عن بدائل.`,
      );
      break;
  }

  lines.push('');
  lines.push('تنويه: هذا التقييم مبني على البيانات المتاحة ولا يغني عن التقييم العقاري المعتمد والاستشارة القانونية.');

  return {
    key: 'final_verdict',
    title: 'الحكم النهائي',
    content: lines.join('\n'),
    sort_order: 6,
  };
}

// ============================================================================
// الدالة الرئيسية — Main Renderer
// ============================================================================

/**
 * توليد اقسام تقييم جدوى الارض
 */
export function renderLandAssessment(
  data: LandAssessmentTemplateData,
): GeneratedInsightSection[] {
  const sections: GeneratedInsightSection[] = [
    generateLocationSection(data),
    generateSpecificationsSection(data),
    generateZoningSection(data),
  ];

  const financials = generateFinancialSection(data);
  if (financials) {
    sections.push(financials);
  }

  sections.push(generateMarketSection(data));
  sections.push(generateVerdictSection(data));

  return sections;
}

/**
 * توليد عنوان تقييم الارض
 */
export function generateLandAssessmentTitle(
  data: LandAssessmentTemplateData,
): string {
  const ctx = data.market_context;
  return `تقييم جدوى ارض — ${ctx.neighborhood_name_ar}، ${ctx.city_name_ar}`;
}
