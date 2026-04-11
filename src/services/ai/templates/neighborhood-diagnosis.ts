/**
 * Basira AI - Neighborhood Diagnosis Template
 * قالب تشخيص الحي
 *
 * يولد تحليلاً عميقاً وشاملاً لحي محدد
 * يتضمن: البصمة الرقمية، الدرجات، مرحلة السوق، المقارنات، نقاط القوة/الضعف
 */

import type {
  InsightTemplate,
  InsightTemplateSection,
  InsightMarketContext,
  GeneratedInsightSection,
} from '@/types/insights';
import type { ScoringOutput } from '@/types/scoring';
import type { MarketPhase } from '@/types/database';
import { MARKET_PHASE_LABELS } from '@/types/scoring';

// ============================================================================
// بيانات التشخيص — Diagnosis Data
// ============================================================================

/** بصمة الحي الرقمية */
export interface NeighborhoodDNA {
  /** نوع المنطقة */
  area_type: 'residential' | 'commercial' | 'mixed' | 'land';
  /** التسمية بالعربية */
  area_type_ar: string;
  /** الكثافة */
  density: 'high' | 'medium' | 'low';
  /** مستوى النضج */
  maturity: 'established' | 'developing' | 'emerging' | 'new';
  /** الاتجاه العام */
  trend_direction: 'ascending' | 'stable' | 'descending';
}

/** تسميات الكثافة */
const DENSITY_LABELS: Record<string, string> = {
  high: 'عالية',
  medium: 'متوسطة',
  low: 'منخفضة',
};

/** تسميات النضج */
const MATURITY_LABELS: Record<string, string> = {
  established: 'مستقر ومتكامل',
  developing: 'قيد التطوير',
  emerging: 'ناشئ',
  new: 'جديد',
};

/** تسميات الاتجاه */
const TREND_LABELS: Record<string, string> = {
  ascending: 'تصاعدي',
  stable: 'مستقر',
  descending: 'تنازلي',
};

/** بيانات تشخيص الحي */
export interface NeighborhoodDiagnosisData {
  /** سياق السوق */
  market_context: InsightMarketContext;
  /** البصمة الرقمية */
  dna: NeighborhoodDNA;
  /** نقاط القوة */
  strengths: string[];
  /** نقاط الضعف */
  weaknesses: string[];
  /** احياء مشابهة */
  comparable_areas?: ComparableArea[];
  /** متوسط سعر المدينة للمقارنة */
  city_avg_price: number;
}

/** حي مشابه للمقارنة */
export interface ComparableArea {
  name_ar: string;
  overall_score: number;
  avg_price: number;
  market_phase: MarketPhase;
  similarity_pct: number;
}

// ============================================================================
// القالب — Template Definition
// ============================================================================

const TEMPLATE_SECTIONS: InsightTemplateSection[] = [
  {
    key: 'identity',
    title_ar: 'هوية الحي',
    template: `{{neighborhood_identity}}`,
    sort_order: 1,
    required: true,
  },
  {
    key: 'dna_profile',
    title_ar: 'البصمة الرقمية',
    template: `{{dna_details}}`,
    sort_order: 2,
    required: true,
  },
  {
    key: 'scoring_deep_dive',
    title_ar: 'التحليل المعمق للدرجات',
    template: `{{scores_deep_dive}}`,
    sort_order: 3,
    required: true,
  },
  {
    key: 'market_phase_analysis',
    title_ar: 'تحليل مرحلة السوق',
    template: `{{phase_analysis}}`,
    sort_order: 4,
    required: true,
  },
  {
    key: 'strengths_weaknesses',
    title_ar: 'نقاط القوة والضعف',
    template: `{{swot_analysis}}`,
    sort_order: 5,
    required: true,
  },
  {
    key: 'comparable_analysis',
    title_ar: 'المقارنة مع الاحياء المشابهة',
    template: `{{comparables}}`,
    sort_order: 6,
    required: false,
  },
  {
    key: 'outlook',
    title_ar: 'النظرة المستقبلية',
    template: `{{outlook_analysis}}`,
    sort_order: 7,
    required: true,
  },
];

export const NEIGHBORHOOD_DIAGNOSIS_TEMPLATE: InsightTemplate = {
  id: 'neighborhood-diagnosis-v1',
  type: 'neighborhood_diagnosis',
  name_ar: 'تشخيص الحي',
  sections: TEMPLATE_SECTIONS,
  required_variables: [
    'neighborhood_name_ar',
    'city_name_ar',
    'scores',
    'market_phase',
    'dna',
    'strengths',
    'weaknesses',
  ],
  version: '1.0.0',
};

// ============================================================================
// مساعدات — Helpers
// ============================================================================

function formatNumber(value: number): string {
  return new Intl.NumberFormat('ar-SA').format(Math.round(value));
}

function getScoreBar(score: number): string {
  if (score >= 80) return 'مرتفع جداً';
  if (score >= 65) return 'مرتفع';
  if (score >= 50) return 'متوسط';
  if (score >= 35) return 'منخفض';
  return 'منخفض جداً';
}

// ============================================================================
// توليد الاقسام — Section Generators
// ============================================================================

function generateIdentitySection(
  data: NeighborhoodDiagnosisData,
): GeneratedInsightSection {
  const ctx = data.market_context;
  const phaseLabel = MARKET_PHASE_LABELS[ctx.market_phase] ?? ctx.market_phase;
  const priceVsCity = ((ctx.avg_price - data.city_avg_price) / data.city_avg_price) * 100;
  const priceRelation =
    priceVsCity > 10
      ? `اعلى من متوسط ${ctx.city_name_ar} بنسبة ${priceVsCity.toFixed(0)}%`
      : priceVsCity < -10
        ? `اقل من متوسط ${ctx.city_name_ar} بنسبة ${Math.abs(priceVsCity).toFixed(0)}%`
        : `قريب من متوسط ${ctx.city_name_ar}`;

  const content = [
    `حي ${ctx.neighborhood_name_ar} — ${ctx.city_name_ar}`,
    '',
    `يقع حي ${ctx.neighborhood_name_ar} في ${ctx.city_name_ar} ويتميز بكونه منطقة ${data.dna.area_type_ar} ذات كثافة ${DENSITY_LABELS[data.dna.density]}. يمر الحي حالياً بمرحلة سوقية "${phaseLabel}" مع درجة كلية ${ctx.scores.overall_score}/100.`,
    '',
    `يبلغ متوسط السعر ${formatNumber(ctx.avg_price)} ريال/م² وهو ${priceRelation}. شهد الحي ${formatNumber(ctx.transaction_count)} صفقة في الفترة الاخيرة مع تغير سعري بنسبة ${ctx.price_change_pct > 0 ? '+' : ''}${ctx.price_change_pct.toFixed(1)}%.`,
  ].join('\n');

  return { key: 'identity', title: 'هوية الحي', content, sort_order: 1 };
}

function generateDNASection(
  data: NeighborhoodDiagnosisData,
): GeneratedInsightSection {
  const dna = data.dna;

  const content = [
    'البصمة الرقمية للحي:',
    '',
    `- نوع المنطقة: ${dna.area_type_ar}`,
    `- الكثافة: ${DENSITY_LABELS[dna.density]}`,
    `- مستوى النضج: ${MATURITY_LABELS[dna.maturity]}`,
    `- الاتجاه العام: ${TREND_LABELS[dna.trend_direction]}`,
    '',
    'التفسير:',
  ];

  if (dna.maturity === 'established' && dna.trend_direction === 'ascending') {
    content.push('منطقة مستقرة ومتكاملة تشهد نمواً ايجابياً — بيئة استثمارية ناضجة وآمنة.');
  } else if (dna.maturity === 'emerging' && dna.trend_direction === 'ascending') {
    content.push('منطقة ناشئة في طور النمو — فرص مبكرة محتملة مع مخاطر اعلى.');
  } else if (dna.trend_direction === 'descending') {
    content.push('اتجاه تنازلي يتطلب دراسة الاسباب قبل اي قرار استثماري.');
  } else {
    content.push('المنطقة تسير في مسار طبيعي متوقع لمرحلة نضجها.');
  }

  return { key: 'dna_profile', title: 'البصمة الرقمية', content: content.join('\n'), sort_order: 2 };
}

function generateScoringDeepDive(
  data: NeighborhoodDiagnosisData,
): GeneratedInsightSection {
  const s = data.market_context.scores;

  const scoreEntries: { label: string; score: number }[] = [
    { label: 'الدرجة الكلية', score: s.overall_score },
    { label: 'درجة الفرصة', score: s.opportunity_score },
    { label: 'درجة المخاطر', score: s.risk_score },
    { label: 'درجة السيولة', score: s.liquidity_score },
    { label: 'درجة الزخم', score: s.momentum_score },
    { label: 'ثقة التسعير', score: s.pricing_confidence },
  ];

  const lines = ['تفصيل الدرجات الست:', ''];

  for (const entry of scoreEntries) {
    lines.push(`- ${entry.label}: ${entry.score}/100 (${getScoreBar(entry.score)})`);
  }

  lines.push('');
  lines.push('التحليل:');

  // افضل واضعف درجة
  const sorted = [...scoreEntries].sort((a, b) => b.score - a.score);
  lines.push(`- اقوى المؤشرات: ${sorted[0].label} (${sorted[0].score})`);
  lines.push(`- اضعف المؤشرات: ${sorted[sorted.length - 1].label} (${sorted[sorted.length - 1].score})`);

  const range = sorted[0].score - sorted[sorted.length - 1].score;
  if (range > 30) {
    lines.push('- فجوة كبيرة بين اقوى واضعف المؤشرات تشير الى عدم تجانس في اداء الحي.');
  } else {
    lines.push('- تقارب المؤشرات يعكس تجانس اداء الحي.');
  }

  return {
    key: 'scoring_deep_dive',
    title: 'التحليل المعمق للدرجات',
    content: lines.join('\n'),
    sort_order: 3,
  };
}

function generatePhaseAnalysisSection(
  data: NeighborhoodDiagnosisData,
): GeneratedInsightSection {
  const ctx = data.market_context;
  const phaseLabel = MARKET_PHASE_LABELS[ctx.market_phase] ?? ctx.market_phase;

  const lines = [
    `مرحلة السوق الحالية: ${phaseLabel}`,
    '',
  ];

  switch (ctx.market_phase) {
    case 'rising':
      lines.push('الحي في مرحلة صعود مدعوم بزخم قوي وطلب متزايد.');
      lines.push('المؤشرات تدعم استمرار النمو على المدى القريب مع مراقبة علامات التشبع.');
      break;
    case 'stable':
      lines.push('الحي في مرحلة استقرار مع تقلبات محدودة.');
      lines.push('بيئة مناسبة للاستثمار المحافظ وطويل الاجل.');
      break;
    case 'overheated':
      lines.push('الحي يشهد حالة حمو زائد مع ارتفاع سريع في الاسعار وتقلبات عالية.');
      lines.push('احتمالية التصحيح السعري مرتفعة — يُنصح بالحذر الشديد.');
      break;
    case 'weak':
      lines.push('الحي يمر بمرحلة ضعف مع تراجع في المؤشرات الاساسية.');
      lines.push('قد تتوفر فرص شراء للمستثمر طويل الاجل ولكن المخاطر مرتفعة.');
      break;
    case 'early_opportunity':
      lines.push('الحي يُظهر علامات فرصة مبكرة مع مؤشرات ايجابية ناشئة.');
      lines.push('فرصة جيدة للدخول المبكر قبل ارتفاع الاسعار بشكل كبير.');
      break;
  }

  return {
    key: 'market_phase_analysis',
    title: 'تحليل مرحلة السوق',
    content: lines.join('\n'),
    sort_order: 4,
  };
}

function generateSWOTSection(
  data: NeighborhoodDiagnosisData,
): GeneratedInsightSection {
  const lines: string[] = [];

  lines.push('نقاط القوة:');
  if (data.strengths.length > 0) {
    for (const s of data.strengths) {
      lines.push(`  + ${s}`);
    }
  } else {
    lines.push('  لم تُرصد نقاط قوة بارزة بناءً على البيانات المتاحة.');
  }

  lines.push('');
  lines.push('نقاط الضعف:');
  if (data.weaknesses.length > 0) {
    for (const w of data.weaknesses) {
      lines.push(`  - ${w}`);
    }
  } else {
    lines.push('  لم تُرصد نقاط ضعف بارزة بناءً على البيانات المتاحة.');
  }

  return {
    key: 'strengths_weaknesses',
    title: 'نقاط القوة والضعف',
    content: lines.join('\n'),
    sort_order: 5,
  };
}

function generateComparablesSection(
  data: NeighborhoodDiagnosisData,
): GeneratedInsightSection | null {
  if (!data.comparable_areas || data.comparable_areas.length === 0) {
    return null;
  }

  const ctx = data.market_context;
  const lines = [
    `مقارنة حي ${ctx.neighborhood_name_ar} مع احياء مشابهة:`,
    '',
  ];

  for (const comp of data.comparable_areas) {
    const phaseLabel = MARKET_PHASE_LABELS[comp.market_phase] ?? comp.market_phase;
    const priceDiff = ((ctx.avg_price - comp.avg_price) / comp.avg_price) * 100;
    const priceDiffStr =
      priceDiff > 0
        ? `اغلى بنسبة ${priceDiff.toFixed(0)}%`
        : priceDiff < 0
          ? `ارخص بنسبة ${Math.abs(priceDiff).toFixed(0)}%`
          : 'نفس المستوى السعري';

    lines.push(`- ${comp.name_ar} (تشابه ${comp.similarity_pct}%):`);
    lines.push(`  الدرجة: ${comp.overall_score} | المرحلة: ${phaseLabel} | السعر: ${formatNumber(comp.avg_price)} ريال/م²`);
    lines.push(`  المقارنة: ${ctx.neighborhood_name_ar} ${priceDiffStr}`);
    lines.push('');
  }

  return {
    key: 'comparable_analysis',
    title: 'المقارنة مع الاحياء المشابهة',
    content: lines.join('\n'),
    sort_order: 6,
  };
}

function generateOutlookSection(
  data: NeighborhoodDiagnosisData,
): GeneratedInsightSection {
  const ctx = data.market_context;
  const lines = ['النظرة المستقبلية:', ''];

  if (ctx.scores.momentum_score >= 65 && ctx.scores.overall_score >= 60) {
    lines.push('المؤشرات الحالية تدعم نظرة ايجابية للحي على المدى القريب. الزخم القوي والدرجة الكلية المرتفعة يشيران الى استمرار النمو.');
  } else if (ctx.scores.momentum_score >= 45 && ctx.scores.overall_score >= 45) {
    lines.push('النظرة محايدة. الحي في مسار طبيعي ولكن لا توجد مؤشرات قوية على تسارع النمو.');
  } else {
    lines.push('النظرة حذرة. ضعف المؤشرات يتطلب مراقبة مستمرة وعدم التسرع في القرارات الاستثمارية.');
  }

  lines.push('');
  lines.push('يُنصح بمتابعة المؤشرات التالية:');
  lines.push('- تطور حجم الصفقات الشهري');
  lines.push('- حركة الاسعار مقارنة بمتوسط المدينة');
  lines.push('- اي مشاريع بنية تحتية قادمة في المنطقة');
  lines.push('- تغيرات في انظمة البناء والتخطيط');

  return {
    key: 'outlook',
    title: 'النظرة المستقبلية',
    content: lines.join('\n'),
    sort_order: 7,
  };
}

// ============================================================================
// الدالة الرئيسية — Main Renderer
// ============================================================================

/**
 * توليد اقسام تشخيص الحي
 */
export function renderNeighborhoodDiagnosis(
  data: NeighborhoodDiagnosisData,
): GeneratedInsightSection[] {
  const sections: GeneratedInsightSection[] = [
    generateIdentitySection(data),
    generateDNASection(data),
    generateScoringDeepDive(data),
    generatePhaseAnalysisSection(data),
    generateSWOTSection(data),
  ];

  const comparables = generateComparablesSection(data);
  if (comparables) {
    sections.push(comparables);
  }

  sections.push(generateOutlookSection(data));

  return sections;
}

/**
 * توليد عنوان تشخيص الحي
 */
export function generateNeighborhoodDiagnosisTitle(
  data: NeighborhoodDiagnosisData,
): string {
  const ctx = data.market_context;
  return `تشخيص حي ${ctx.neighborhood_name_ar} — ${ctx.city_name_ar}`;
}
