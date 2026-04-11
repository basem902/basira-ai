/**
 * Basira AI - Pricing Narrative Template
 * قالب تفسير التسعير
 *
 * يولد سرداً تحليلياً لحركة الاسعار في حي محدد
 * يتضمن: اتجاهات الاسعار، الاشارات، المقارنات، مستوى الثقة
 */

import type {
  InsightTemplate,
  InsightTemplateSection,
  InsightMarketContext,
  GeneratedInsightSection,
} from '@/types/insights';
import type { PricingSignalType, SignalSeverity } from '@/types/database';
import { MARKET_PHASE_LABELS } from '@/types/scoring';

// ============================================================================
// بيانات التسعير — Pricing Data
// ============================================================================

/** اشارة تسعير مبسطة */
export interface PricingSignalItem {
  type: PricingSignalType;
  severity: SignalSeverity;
  value: number;
  description_ar: string;
}

/** بيانات سلسلة زمنية شهرية */
export interface MonthlyPriceTrend {
  month: string;
  avg_price: number;
  median_price: number;
  transaction_count: number;
}

/** بيانات مقارنة سعرية مع حي آخر */
export interface PriceComparable {
  name_ar: string;
  avg_price: number;
  median_price: number;
  price_change_pct: number;
}

/** بيانات قالب تفسير التسعير */
export interface PricingNarrativeData {
  /** سياق السوق */
  market_context: InsightMarketContext;
  /** اشارات التسعير النشطة */
  signals: PricingSignalItem[];
  /** بيانات الاتجاه الشهري */
  monthly_trends: MonthlyPriceTrend[];
  /** احياء للمقارنة */
  comparables?: PriceComparable[];
  /** متوسط سعر المدينة */
  city_avg_price: number;
}

// ============================================================================
// القالب — Template Definition
// ============================================================================

/** تسميات انواع الاشارات بالعربية */
const SIGNAL_TYPE_LABELS: Record<PricingSignalType, string> = {
  price_surge: 'ارتفاع حاد في السعر',
  price_drop: 'انخفاض في السعر',
  high_demand: 'طلب مرتفع',
  low_supply: 'عرض منخفض',
  price_correction: 'تصحيح سعري',
  undervalued: 'اقل من القيمة العادلة',
  overvalued: 'اعلى من القيمة العادلة',
};

/** تسميات مستويات الحدة */
const SEVERITY_LABELS: Record<SignalSeverity, string> = {
  low: 'منخفض',
  medium: 'متوسط',
  high: 'مرتفع',
  critical: 'حرج',
};

const TEMPLATE_SECTIONS: InsightTemplateSection[] = [
  {
    key: 'price_overview',
    title_ar: 'نظرة عامة على الاسعار',
    template: `{{price_summary}}`,
    sort_order: 1,
    required: true,
  },
  {
    key: 'trend_analysis',
    title_ar: 'تحليل الاتجاه',
    template: `{{trend_details}}`,
    sort_order: 2,
    required: true,
  },
  {
    key: 'active_signals',
    title_ar: 'الاشارات النشطة',
    template: `{{signals_list}}`,
    sort_order: 3,
    required: true,
  },
  {
    key: 'price_comparisons',
    title_ar: 'المقارنات السعرية',
    template: `{{comparisons}}`,
    sort_order: 4,
    required: false,
  },
  {
    key: 'confidence_assessment',
    title_ar: 'تقييم الثقة',
    template: `{{confidence_details}}`,
    sort_order: 5,
    required: true,
  },
];

export const PRICING_NARRATIVE_TEMPLATE: InsightTemplate = {
  id: 'pricing-narrative-v1',
  type: 'pricing_narrative',
  name_ar: 'تفسير التسعير',
  sections: TEMPLATE_SECTIONS,
  required_variables: [
    'neighborhood_name_ar',
    'city_name_ar',
    'avg_price',
    'median_price',
    'price_change_pct',
    'signals',
  ],
  version: '1.0.0',
};

// ============================================================================
// مساعدات — Helpers
// ============================================================================

function formatNumber(value: number): string {
  return new Intl.NumberFormat('ar-SA').format(Math.round(value));
}

function analyzeTrendDirection(trends: MonthlyPriceTrend[]): {
  direction: string;
  consistency: string;
  volatility: string;
} {
  if (trends.length < 2) {
    return { direction: 'غير محدد', consistency: 'غير محدد', volatility: 'غير محدد' };
  }

  const prices = trends.map((t) => t.avg_price);
  let increases = 0;
  let decreases = 0;

  for (let i = 1; i < prices.length; i++) {
    if (prices[i] > prices[i - 1]) increases++;
    else if (prices[i] < prices[i - 1]) decreases++;
  }

  const total = prices.length - 1;

  let direction: string;
  if (increases > total * 0.6) direction = 'تصاعدي';
  else if (decreases > total * 0.6) direction = 'تنازلي';
  else direction = 'متذبذب';

  const consistencyRatio = Math.max(increases, decreases) / total;
  let consistency: string;
  if (consistencyRatio > 0.8) consistency = 'عالي الاتساق';
  else if (consistencyRatio > 0.6) consistency = 'متوسط الاتساق';
  else consistency = 'منخفض الاتساق';

  // حساب التقلب
  const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
  const variance =
    prices.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / prices.length;
  const cv = (Math.sqrt(variance) / mean) * 100;

  let volatility: string;
  if (cv > 15) volatility = 'مرتفع';
  else if (cv > 7) volatility = 'متوسط';
  else volatility = 'منخفض';

  return { direction, consistency, volatility };
}

// ============================================================================
// توليد الاقسام — Section Generators
// ============================================================================

function generatePriceOverview(data: PricingNarrativeData): GeneratedInsightSection {
  const ctx = data.market_context;
  const phaseLabel = MARKET_PHASE_LABELS[ctx.market_phase] ?? ctx.market_phase;
  const priceVsCity = ((ctx.avg_price - data.city_avg_price) / data.city_avg_price) * 100;
  const dir = ctx.price_change_pct > 0 ? 'ارتفع' : ctx.price_change_pct < 0 ? 'انخفض' : 'استقر';
  const absPct = Math.abs(ctx.price_change_pct).toFixed(1);

  const lines = [
    `تحليل حركة الاسعار في حي ${ctx.neighborhood_name_ar} — ${ctx.city_name_ar}`,
    '',
    'المؤشرات الاساسية:',
    `- متوسط السعر: ${formatNumber(ctx.avg_price)} ريال/م²`,
    `- وسيط السعر: ${formatNumber(ctx.median_price)} ريال/م²`,
    `- التغير: ${dir} بنسبة ${absPct}%`,
    `- عدد الصفقات: ${formatNumber(ctx.transaction_count)}`,
    `- مرحلة السوق: ${phaseLabel}`,
    '',
    `مقارنة بمتوسط ${ctx.city_name_ar}: الحي ${priceVsCity > 5 ? `اعلى بنسبة ${priceVsCity.toFixed(0)}%` : priceVsCity < -5 ? `اقل بنسبة ${Math.abs(priceVsCity).toFixed(0)}%` : 'في نفس المستوى'}`,
  ];

  return {
    key: 'price_overview',
    title: 'نظرة عامة على الاسعار',
    content: lines.join('\n'),
    sort_order: 1,
  };
}

function generateTrendAnalysis(data: PricingNarrativeData): GeneratedInsightSection {
  const trends = data.monthly_trends;
  const analysis = analyzeTrendDirection(trends);

  const lines = [
    'تحليل الاتجاه السعري:',
    '',
    `- الاتجاه العام: ${analysis.direction}`,
    `- مستوى الاتساق: ${analysis.consistency}`,
    `- مستوى التقلب: ${analysis.volatility}`,
    '',
  ];

  if (trends.length >= 2) {
    const first = trends[0];
    const last = trends[trends.length - 1];
    const totalChange = ((last.avg_price - first.avg_price) / first.avg_price) * 100;

    lines.push(`خلال الفترة المرصودة (${trends.length} شهر):`);
    lines.push(`- السعر في البداية: ${formatNumber(first.avg_price)} ريال/م²`);
    lines.push(`- السعر في النهاية: ${formatNumber(last.avg_price)} ريال/م²`);
    lines.push(`- اجمالي التغير: ${totalChange > 0 ? '+' : ''}${totalChange.toFixed(1)}%`);
    lines.push('');

    // حجم الصفقات
    const avgVolume =
      trends.reduce((sum, t) => sum + t.transaction_count, 0) / trends.length;
    const lastVolume = last.transaction_count;

    if (lastVolume > avgVolume * 1.2) {
      lines.push('حجم الصفقات الاخير اعلى من المتوسط مما يعزز موثوقية الاتجاه.');
    } else if (lastVolume < avgVolume * 0.8) {
      lines.push('تراجع حجم الصفقات مؤخراً قد يشير الى تغير في ديناميكيات السوق.');
    }
  } else {
    lines.push('البيانات غير كافية لتحليل اتجاه دقيق.');
  }

  return {
    key: 'trend_analysis',
    title: 'تحليل الاتجاه',
    content: lines.join('\n'),
    sort_order: 2,
  };
}

function generateSignalsSection(data: PricingNarrativeData): GeneratedInsightSection {
  const lines: string[] = [];

  if (data.signals.length === 0) {
    lines.push('لم تُرصد اشارات تسعير نشطة حالياً.');
    lines.push('هذا يشير الى استقرار نسبي في حركة الاسعار.');
  } else {
    lines.push(`تم رصد ${data.signals.length} اشارة تسعير نشطة:`);
    lines.push('');

    // ترتيب حسب الحدة
    const sorted = [...data.signals].sort((a, b) => {
      const order: Record<SignalSeverity, number> = {
        critical: 0,
        high: 1,
        medium: 2,
        low: 3,
      };
      return order[a.severity] - order[b.severity];
    });

    for (const signal of sorted) {
      const typeLabel = SIGNAL_TYPE_LABELS[signal.type] ?? signal.type;
      const sevLabel = SEVERITY_LABELS[signal.severity];
      lines.push(`- ${typeLabel} (${sevLabel}):`);
      lines.push(`  ${signal.description_ar}`);
      lines.push('');
    }

    // تحليل مجمع
    const criticalCount = data.signals.filter(
      (s) => s.severity === 'critical' || s.severity === 'high',
    ).length;
    if (criticalCount > 0) {
      lines.push(`تحذير: ${criticalCount} اشارة ذات حدة مرتفعة تتطلب اهتماماً خاصاً.`);
    }
  }

  return {
    key: 'active_signals',
    title: 'الاشارات النشطة',
    content: lines.join('\n'),
    sort_order: 3,
  };
}

function generateComparisonsSection(
  data: PricingNarrativeData,
): GeneratedInsightSection | null {
  if (!data.comparables || data.comparables.length === 0) {
    return null;
  }

  const ctx = data.market_context;
  const lines = [
    `مقارنة سعرية لحي ${ctx.neighborhood_name_ar} مع احياء مشابهة:`,
    '',
  ];

  for (const comp of data.comparables) {
    const diff = ((ctx.avg_price - comp.avg_price) / comp.avg_price) * 100;
    const diffStr =
      diff > 0
        ? `اعلى بنسبة ${diff.toFixed(0)}%`
        : diff < 0
          ? `اقل بنسبة ${Math.abs(diff).toFixed(0)}%`
          : 'مماثل';

    lines.push(`- ${comp.name_ar}:`);
    lines.push(`  المتوسط: ${formatNumber(comp.avg_price)} ريال/م² | التغير: ${comp.price_change_pct > 0 ? '+' : ''}${comp.price_change_pct.toFixed(1)}%`);
    lines.push(`  الفرق: ${ctx.neighborhood_name_ar} ${diffStr}`);
    lines.push('');
  }

  return {
    key: 'price_comparisons',
    title: 'المقارنات السعرية',
    content: lines.join('\n'),
    sort_order: 4,
  };
}

function generateConfidenceSection(
  data: PricingNarrativeData,
): GeneratedInsightSection {
  const ctx = data.market_context;
  const confidence = ctx.scores.pricing_confidence;

  let level: string;
  let explanation: string;

  if (confidence >= 80) {
    level = 'مرتفع';
    explanation = 'البيانات كافية وموثوقة لاتخاذ قرارات مبنية على التحليل السعري.';
  } else if (confidence >= 60) {
    level = 'جيد';
    explanation = 'البيانات معقولة ولكن يُنصح بالتحقق الميداني لتعزيز القرار.';
  } else if (confidence >= 40) {
    level = 'متوسط';
    explanation = 'البيانات محدودة. يجب التعامل مع التحليل كمؤشر عام وليس اساساً نهائياً للقرار.';
  } else {
    level = 'منخفض';
    explanation = 'البيانات غير كافية. التحليل السعري تقريبي ويتطلب مصادر بيانات اضافية.';
  }

  const lines = [
    `مستوى الثقة في التحليل: ${level} (${confidence}/100)`,
    '',
    explanation,
    '',
    'عوامل الثقة:',
    `- عدد الصفقات: ${formatNumber(ctx.transaction_count)} ${ctx.transaction_count >= 30 ? '(كافٍ)' : ctx.transaction_count >= 10 ? '(مقبول)' : '(غير كافٍ)'}`,
    `- ثقة التسعير: ${confidence}/100`,
  ];

  if (ctx.transaction_count < 10) {
    lines.push('');
    lines.push('تنبيه: عدد الصفقات المنخفض يقلل من موثوقية التحليل السعري.');
  }

  return {
    key: 'confidence_assessment',
    title: 'تقييم الثقة',
    content: lines.join('\n'),
    sort_order: 5,
  };
}

// ============================================================================
// الدالة الرئيسية — Main Renderer
// ============================================================================

/**
 * توليد اقسام تفسير التسعير
 */
export function renderPricingNarrative(
  data: PricingNarrativeData,
): GeneratedInsightSection[] {
  const sections: GeneratedInsightSection[] = [
    generatePriceOverview(data),
    generateTrendAnalysis(data),
    generateSignalsSection(data),
  ];

  const comparisons = generateComparisonsSection(data);
  if (comparisons) {
    sections.push(comparisons);
  }

  sections.push(generateConfidenceSection(data));

  return sections;
}

/**
 * توليد عنوان تفسير التسعير
 */
export function generatePricingNarrativeTitle(
  data: PricingNarrativeData,
): string {
  const ctx = data.market_context;
  return `تفسير التسعير: حي ${ctx.neighborhood_name_ar} — ${ctx.city_name_ar}`;
}
