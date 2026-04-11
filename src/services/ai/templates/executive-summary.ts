/**
 * Basira AI - Executive Summary Template
 * قالب الملخص التنفيذي للسوق
 *
 * يولد نظرة عامة شاملة على حالة السوق العقاري
 * يتضمن: المقاييس الرئيسية، الاحياء الابرز، توزيع مراحل السوق، الاتجاهات
 */

import type {
  InsightTemplate,
  InsightTemplateSection,
  InsightMarketContext,
  GeneratedInsightSection,
} from '@/types/insights';
import type { MarketPhase } from '@/types/database';
import { MARKET_PHASE_LABELS } from '@/types/scoring';

// ============================================================================
// بيانات مخصصة للملخص التنفيذي — Executive Summary Data
// ============================================================================

/** بيانات اضافية مطلوبة لتوليد الملخص التنفيذي */
export interface ExecutiveSummaryData {
  /** اسم المدينة بالعربية */
  city_name_ar: string;
  /** الفترة الزمنية */
  period_label: string;
  /** اجمالي عدد الصفقات */
  total_transactions: number;
  /** اجمالي حجم التداول */
  total_volume: number;
  /** متوسط السعر العام */
  city_avg_price: number;
  /** نسبة التغير في متوسط السعر */
  city_price_change_pct: number;
  /** ابرز الاحياء (مرتبة حسب الدرجة) */
  top_neighborhoods: TopNeighborhoodSummary[];
  /** توزيع مراحل السوق */
  phase_distribution: PhaseDistribution[];
  /** اتجاهات رئيسية */
  key_trends: string[];
}

/** ملخص حي بارز */
export interface TopNeighborhoodSummary {
  name_ar: string;
  overall_score: number;
  market_phase: MarketPhase;
  avg_price: number;
  price_change_pct: number;
  transaction_count: number;
}

/** توزيع مرحلة السوق */
export interface PhaseDistribution {
  phase: MarketPhase;
  count: number;
  percentage: number;
}

// ============================================================================
// القالب — Template Definition
// ============================================================================

const TEMPLATE_SECTIONS: InsightTemplateSection[] = [
  {
    key: 'overview',
    title_ar: 'نظرة عامة',
    template: `يقدم هذا الملخص التنفيذي نظرة شاملة على سوق {{city_name_ar}} العقاري خلال فترة {{period_label}}.

شهد السوق {{total_transactions}} صفقة بإجمالي حجم تداول {{total_volume_formatted}} ريال سعودي. بلغ متوسط السعر {{city_avg_price_formatted}} ريال/م² {{price_direction}} بنسبة {{city_price_change_pct}}% مقارنة بالفترة السابقة.`,
    sort_order: 1,
    required: true,
  },
  {
    key: 'top_neighborhoods',
    title_ar: 'الاحياء الابرز اداءً',
    template: `تصدرت الاحياء التالية تقييمات السوق خلال الفترة:

{{top_neighborhoods_list}}`,
    sort_order: 2,
    required: true,
  },
  {
    key: 'phase_distribution',
    title_ar: 'توزيع مراحل السوق',
    template: `يتوزع السوق حالياً عبر المراحل التالية:

{{phase_distribution_list}}

{{phase_analysis}}`,
    sort_order: 3,
    required: true,
  },
  {
    key: 'key_trends',
    title_ar: 'الاتجاهات الرئيسية',
    template: `رصدت المنصة الاتجاهات التالية خلال الفترة:

{{trends_list}}`,
    sort_order: 4,
    required: true,
  },
  {
    key: 'recommendations',
    title_ar: 'التوصيات',
    template: `بناءً على التحليل الشامل للسوق:

{{recommendations_list}}`,
    sort_order: 5,
    required: true,
  },
];

export const EXECUTIVE_SUMMARY_TEMPLATE: InsightTemplate = {
  id: 'executive-summary-v1',
  type: 'executive_summary',
  name_ar: 'ملخص تنفيذي للسوق',
  sections: TEMPLATE_SECTIONS,
  required_variables: [
    'city_name_ar',
    'period_label',
    'total_transactions',
    'total_volume',
    'city_avg_price',
    'city_price_change_pct',
    'top_neighborhoods',
    'phase_distribution',
    'key_trends',
  ],
  version: '1.0.0',
};

// ============================================================================
// مساعدات التنسيق — Formatting Helpers
// ============================================================================

/** تنسيق الارقام بالعربية مع فاصل الالاف */
function formatNumber(value: number): string {
  return new Intl.NumberFormat('ar-SA').format(Math.round(value));
}

/** تنسيق المبالغ المالية */
function formatCurrency(value: number): string {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(1)} مليار`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)} مليون`;
  }
  return formatNumber(value);
}

/** تحديد اتجاه التغير */
function getPriceDirection(changePct: number): string {
  if (changePct > 2) return 'مرتفعاً';
  if (changePct < -2) return 'منخفضاً';
  return 'مستقراً';
}

/** تحديد لون الدرجة (وصفي) */
function getScoreLabel(score: number): string {
  if (score >= 80) return 'ممتاز';
  if (score >= 65) return 'جيد';
  if (score >= 50) return 'متوسط';
  if (score >= 35) return 'ضعيف';
  return 'متدنٍ';
}

// ============================================================================
// توليد الاقسام — Section Generators
// ============================================================================

/** توليد قسم النظرة العامة */
function generateOverviewSection(data: ExecutiveSummaryData): GeneratedInsightSection {
  const priceDir = getPriceDirection(data.city_price_change_pct);
  const absPct = Math.abs(data.city_price_change_pct).toFixed(1);

  const content = [
    `يقدم هذا الملخص التنفيذي نظرة شاملة على سوق ${data.city_name_ar} العقاري خلال فترة ${data.period_label}.`,
    '',
    `شهد السوق ${formatNumber(data.total_transactions)} صفقة بإجمالي حجم تداول ${formatCurrency(data.total_volume)} ريال سعودي. بلغ متوسط السعر ${formatNumber(data.city_avg_price)} ريال/م² ${priceDir} بنسبة ${absPct}% مقارنة بالفترة السابقة.`,
  ].join('\n');

  return { key: 'overview', title: 'نظرة عامة', content, sort_order: 1 };
}

/** توليد قسم الاحياء الابرز */
function generateTopNeighborhoodsSection(
  data: ExecutiveSummaryData,
): GeneratedInsightSection {
  const lines: string[] = [
    'تصدرت الاحياء التالية تقييمات السوق خلال الفترة:',
    '',
  ];

  data.top_neighborhoods.forEach((n, i) => {
    const phaseLabel = MARKET_PHASE_LABELS[n.market_phase] ?? n.market_phase;
    const scoreLabel = getScoreLabel(n.overall_score);
    const dir = getPriceDirection(n.price_change_pct);
    const absPct = Math.abs(n.price_change_pct).toFixed(1);

    lines.push(
      `${i + 1}. ${n.name_ar} — الدرجة الكلية: ${n.overall_score} (${scoreLabel}) | المرحلة: ${phaseLabel}`,
    );
    lines.push(
      `   متوسط السعر: ${formatNumber(n.avg_price)} ريال/م² (${dir} ${absPct}%) | عدد الصفقات: ${formatNumber(n.transaction_count)}`,
    );
    lines.push('');
  });

  return {
    key: 'top_neighborhoods',
    title: 'الاحياء الابرز اداءً',
    content: lines.join('\n'),
    sort_order: 2,
  };
}

/** توليد قسم توزيع مراحل السوق */
function generatePhaseDistributionSection(
  data: ExecutiveSummaryData,
): GeneratedInsightSection {
  const lines: string[] = [
    'يتوزع السوق حالياً عبر المراحل التالية:',
    '',
  ];

  const sortedPhases = [...data.phase_distribution].sort(
    (a, b) => b.percentage - a.percentage,
  );

  for (const p of sortedPhases) {
    const phaseLabel = MARKET_PHASE_LABELS[p.phase] ?? p.phase;
    lines.push(
      `- ${phaseLabel}: ${p.count} حي (${p.percentage.toFixed(0)}%)`,
    );
  }

  lines.push('');

  // تحليل اضافي
  const risingCount =
    sortedPhases.find((p) => p.phase === 'rising')?.count ?? 0;
  const weakCount =
    sortedPhases.find((p) => p.phase === 'weak')?.count ?? 0;
  const earlyCount =
    sortedPhases.find((p) => p.phase === 'early_opportunity')?.count ?? 0;

  if (risingCount > weakCount) {
    lines.push(
      'يشير التوزيع الى حالة ايجابية عامة في السوق مع غلبة الاحياء الصاعدة.',
    );
  } else if (weakCount > risingCount) {
    lines.push(
      'يشير التوزيع الى حالة حذرة في السوق مع ارتفاع نسبة الاحياء الضعيفة.',
    );
  } else {
    lines.push('يشير التوزيع الى حالة متوازنة نسبياً في السوق.');
  }

  if (earlyCount > 0) {
    lines.push(
      `تتوفر ${earlyCount} فرصة مبكرة تستحق المتابعة.`,
    );
  }

  return {
    key: 'phase_distribution',
    title: 'توزيع مراحل السوق',
    content: lines.join('\n'),
    sort_order: 3,
  };
}

/** توليد قسم الاتجاهات */
function generateTrendsSection(
  data: ExecutiveSummaryData,
): GeneratedInsightSection {
  const lines: string[] = [
    'رصدت المنصة الاتجاهات التالية خلال الفترة:',
    '',
  ];

  data.key_trends.forEach((trend, i) => {
    lines.push(`${i + 1}. ${trend}`);
  });

  return {
    key: 'key_trends',
    title: 'الاتجاهات الرئيسية',
    content: lines.join('\n'),
    sort_order: 4,
  };
}

/** توليد قسم التوصيات */
function generateRecommendationsSection(
  data: ExecutiveSummaryData,
): GeneratedInsightSection {
  const recommendations: string[] = [];

  // توصيات مبنية على البيانات
  if (data.city_price_change_pct > 5) {
    recommendations.push(
      'السوق في حالة نمو نشط — يُنصح بمراقبة علامات الحمو الزائد وتقييم المخاطر قبل الدخول.',
    );
  } else if (data.city_price_change_pct < -5) {
    recommendations.push(
      'السوق يشهد تراجعاً — قد تتوفر فرص شراء بأسعار مناسبة للمستثمر طويل الاجل.',
    );
  } else {
    recommendations.push(
      'السوق مستقر نسبياً — بيئة مناسبة لاتخاذ قرارات مدروسة بعيداً عن ضغوط التقلب.',
    );
  }

  const earlyPhase = data.phase_distribution.find(
    (p) => p.phase === 'early_opportunity',
  );
  if (earlyPhase && earlyPhase.count > 0) {
    recommendations.push(
      `تتوفر ${earlyPhase.count} منطقة ذات فرص مبكرة — يُنصح بدراستها للاستثمار المبكر.`,
    );
  }

  const overheated = data.phase_distribution.find(
    (p) => p.phase === 'overheated',
  );
  if (overheated && overheated.count > 0) {
    recommendations.push(
      `${overheated.count} منطقة في حالة حمو زائد — يُنصح بالحذر وتجنب الشراء بأسعار مرتفعة.`,
    );
  }

  if (data.top_neighborhoods.length > 0) {
    const topName = data.top_neighborhoods[0].name_ar;
    recommendations.push(
      `حي ${topName} يتصدر التقييمات — يستحق دراسة معمقة كوجهة استثمارية.`,
    );
  }

  const lines = [
    'بناءً على التحليل الشامل للسوق:',
    '',
    ...recommendations.map((r, i) => `${i + 1}. ${r}`),
  ];

  return {
    key: 'recommendations',
    title: 'التوصيات',
    content: lines.join('\n'),
    sort_order: 5,
  };
}

// ============================================================================
// الدالة الرئيسية — Main Template Renderer
// ============================================================================

/**
 * توليد اقسام الملخص التنفيذي من البيانات
 *
 * @param data بيانات الملخص التنفيذي
 * @returns قائمة الاقسام المولدة
 */
export function renderExecutiveSummary(
  data: ExecutiveSummaryData,
): GeneratedInsightSection[] {
  return [
    generateOverviewSection(data),
    generateTopNeighborhoodsSection(data),
    generatePhaseDistributionSection(data),
    generateTrendsSection(data),
    generateRecommendationsSection(data),
  ];
}

/**
 * توليد العنوان للملخص التنفيذي
 */
export function generateExecutiveSummaryTitle(
  data: ExecutiveSummaryData,
): string {
  return `الملخص التنفيذي لسوق ${data.city_name_ar} العقاري — ${data.period_label}`;
}
