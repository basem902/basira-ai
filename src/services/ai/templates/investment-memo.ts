/**
 * Basira AI - Investment Memo Template
 * قالب المذكرة الاستثمارية
 *
 * يولد مذكرة استثمارية مهنية لحي محدد
 * يتضمن: الدرجات، بيانات التسعير، تقييم المخاطر، التوصية، عائد الاستثمار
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
// بيانات المذكرة — Memo Data
// ============================================================================

/**
 * توصية الاستثمار
 *
 * ملاحظة: هذه القيم تطابق CHECK constraint في جدول investment_memos:
 * investment_memos_recommendation_check → strong_buy | buy | hold | sell | strong_sell
 */
export type Recommendation =
  | 'strong_buy'
  | 'buy'
  | 'hold'
  | 'sell'
  | 'strong_sell';

/** @deprecated اسم قديم — استخدم Recommendation */
export type InvestmentRecommendation = Recommendation;

/** تسميات التوصيات بالعربية */
export const RECOMMENDATION_LABELS: Record<Recommendation, string> = {
  strong_buy: 'شراء قوي',
  buy: 'شراء',
  hold: 'احتفاظ',
  sell: 'بيع',
  strong_sell: 'بيع قوي',
};

/** بيانات اضافية للمذكرة الاستثمارية */
export interface InvestmentMemoData {
  /** سياق السوق */
  market_context: InsightMarketContext;
  /** توقعات العائد السنوي */
  expected_annual_return_pct: number;
  /** فترة الاستثمار المقترحة بالاشهر */
  holding_period_months: number;
  /** احياء مقارنة */
  comparable_neighborhoods?: ComparableNeighborhood[];
  /** ملاحظات اضافية */
  additional_notes?: string;
}

/** حي للمقارنة */
export interface ComparableNeighborhood {
  name_ar: string;
  overall_score: number;
  avg_price: number;
  market_phase: MarketPhase;
}

// ============================================================================
// القالب — Template Definition
// ============================================================================

const TEMPLATE_SECTIONS: InsightTemplateSection[] = [
  {
    key: 'header',
    title_ar: 'ملخص الفرصة',
    template: `مذكرة استثمارية: {{neighborhood_name_ar}} — {{city_name_ar}}
التاريخ: {{date}}
التوصية: {{recommendation}}`,
    sort_order: 1,
    required: true,
  },
  {
    key: 'scoring_analysis',
    title_ar: 'تحليل الدرجات',
    template: `{{scores_breakdown}}`,
    sort_order: 2,
    required: true,
  },
  {
    key: 'pricing_data',
    title_ar: 'بيانات التسعير',
    template: `{{pricing_analysis}}`,
    sort_order: 3,
    required: true,
  },
  {
    key: 'risk_assessment',
    title_ar: 'تقييم المخاطر',
    template: `{{risk_analysis}}`,
    sort_order: 4,
    required: true,
  },
  {
    key: 'roi_projection',
    title_ar: 'توقعات العائد',
    template: `{{roi_details}}`,
    sort_order: 5,
    required: true,
  },
  {
    key: 'recommendation',
    title_ar: 'التوصية النهائية',
    template: `{{final_recommendation}}`,
    sort_order: 6,
    required: true,
  },
];

export const INVESTMENT_MEMO_TEMPLATE: InsightTemplate = {
  id: 'investment-memo-v1',
  type: 'investment_memo',
  name_ar: 'مذكرة استثمارية',
  sections: TEMPLATE_SECTIONS,
  required_variables: [
    'neighborhood_name_ar',
    'city_name_ar',
    'scores',
    'market_phase',
    'avg_price',
    'price_change_pct',
  ],
  version: '1.0.0',
};

// ============================================================================
// مساعدات — Helpers
// ============================================================================

function formatNumber(value: number): string {
  return new Intl.NumberFormat('ar-SA').format(Math.round(value));
}

/** تحديد التوصية بناءً على الدرجات */
export function determineRecommendation(
  scores: ScoringOutput,
  marketPhase: MarketPhase,
  priceChangePct: number,
): Recommendation {
  const { overall_score, opportunity_score, risk_score } = scores;

  // بيع قوي: فرصة منخفضة جداً او مخاطر مرتفعة جداً او حمو شديد مع مخاطر مرتفعة
  if (
    (marketPhase === 'overheated' && risk_score > 75) ||
    risk_score >= 80 ||
    opportunity_score < 25
  ) {
    return 'strong_sell';
  }

  // بيع: فرصة منخفضة / مخاطر مرتفعة
  if (
    (marketPhase === 'overheated' && risk_score > 60) ||
    (marketPhase === 'weak' && overall_score < 40) ||
    risk_score >= 65 ||
    opportunity_score < 40
  ) {
    return 'sell';
  }

  // شراء قوي: فرصة مرتفعة جداً مع مخاطر منخفضة
  if (overall_score >= 75 && opportunity_score >= 70 && risk_score < 50) {
    return 'strong_buy';
  }

  // شراء: فرصة مرتفعة مع مخاطر منخفضة-متوسطة
  if (overall_score >= 60 && opportunity_score >= 55 && risk_score < 60) {
    return 'buy';
  }

  // احتفاظ: فرصة متوسطة او سوق مستقر
  return 'hold';
}

/** تصنيف المخاطر */
function getRiskLevel(riskScore: number): string {
  if (riskScore >= 70) return 'مرتفع';
  if (riskScore >= 45) return 'متوسط';
  return 'منخفض';
}

/** وصف الدرجة */
function describeScore(label: string, score: number): string {
  let quality: string;
  if (score >= 80) quality = 'ممتاز';
  else if (score >= 65) quality = 'جيد';
  else if (score >= 50) quality = 'متوسط';
  else if (score >= 35) quality = 'ضعيف';
  else quality = 'متدنٍ';

  return `${label}: ${score}/100 (${quality})`;
}

// ============================================================================
// توليد الاقسام — Section Generators
// ============================================================================

function generateHeaderSection(data: InvestmentMemoData): GeneratedInsightSection {
  const ctx = data.market_context;
  const recommendation = determineRecommendation(
    ctx.scores,
    ctx.market_phase,
    ctx.price_change_pct,
  );
  const recLabel = RECOMMENDATION_LABELS[recommendation];
  const phaseLabel = MARKET_PHASE_LABELS[ctx.market_phase] ?? ctx.market_phase;
  const today = new Date().toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const content = [
    `مذكرة استثمارية: ${ctx.neighborhood_name_ar} — ${ctx.city_name_ar}`,
    `التاريخ: ${today}`,
    `التوصية: ${recLabel}`,
    `مرحلة السوق: ${phaseLabel}`,
    `الدرجة الكلية: ${ctx.scores.overall_score}/100`,
    '',
    `يقدم هذا التقرير تحليلاً استثمارياً شاملاً لحي ${ctx.neighborhood_name_ar} في ${ctx.city_name_ar}، يتضمن تقييم الفرص والمخاطر مع توصيات مبنية على البيانات.`,
  ].join('\n');

  return { key: 'header', title: 'ملخص الفرصة', content, sort_order: 1 };
}

function generateScoringSection(data: InvestmentMemoData): GeneratedInsightSection {
  const s = data.market_context.scores;

  const lines = [
    'تقييم الحي وفق منظومة بصيرة للدرجات الست:',
    '',
    `- ${describeScore('الدرجة الكلية', s.overall_score)}`,
    `- ${describeScore('درجة الفرصة', s.opportunity_score)}`,
    `- ${describeScore('درجة المخاطر', s.risk_score)}`,
    `- ${describeScore('درجة السيولة', s.liquidity_score)}`,
    `- ${describeScore('درجة الزخم', s.momentum_score)}`,
    `- ${describeScore('ثقة التسعير', s.pricing_confidence)}`,
  ];

  // تحليل تفسيري
  lines.push('');
  if (s.overall_score >= 70) {
    lines.push('يحقق الحي درجات قوية تعكس بيئة استثمارية واعدة.');
  } else if (s.overall_score >= 50) {
    lines.push('يحقق الحي درجات متوسطة تتطلب تحليلاً اعمق قبل اتخاذ القرار.');
  } else {
    lines.push('الدرجات تشير الى تحديات تتطلب حذراً في التعامل مع هذه المنطقة.');
  }

  if (s.opportunity_score > s.risk_score + 20) {
    lines.push('نسبة الفرصة الى المخاطر ايجابية بشكل واضح.');
  } else if (s.risk_score > s.opportunity_score + 20) {
    lines.push('نسبة المخاطر مرتفعة مقارنة بالفرص المتاحة.');
  }

  return {
    key: 'scoring_analysis',
    title: 'تحليل الدرجات',
    content: lines.join('\n'),
    sort_order: 2,
  };
}

function generatePricingSection(data: InvestmentMemoData): GeneratedInsightSection {
  const ctx = data.market_context;
  const dir = ctx.price_change_pct > 0 ? 'ارتفع' : ctx.price_change_pct < 0 ? 'انخفض' : 'استقر';
  const absPct = Math.abs(ctx.price_change_pct).toFixed(1);

  const lines = [
    'المؤشرات السعرية للحي:',
    '',
    `- متوسط السعر: ${formatNumber(ctx.avg_price)} ريال/م²`,
    `- وسيط السعر: ${formatNumber(ctx.median_price)} ريال/م²`,
    `- عدد الصفقات: ${formatNumber(ctx.transaction_count)} صفقة`,
    `- التغير السعري: ${dir} بنسبة ${absPct}%`,
    `- التغير في الحجم: ${ctx.volume_change_pct > 0 ? '+' : ''}${ctx.volume_change_pct.toFixed(1)}%`,
    '',
  ];

  // تحليل الفجوة بين المتوسط والوسيط
  const gap = ((ctx.avg_price - ctx.median_price) / ctx.median_price) * 100;
  if (Math.abs(gap) > 15) {
    lines.push(
      `الفجوة بين المتوسط والوسيط (${gap.toFixed(1)}%) تشير الى وجود صفقات استثنائية تؤثر على المتوسط.`,
    );
  } else {
    lines.push('التوزيع السعري متجانس نسبياً مما يعزز موثوقية المتوسط.');
  }

  if (ctx.scores.pricing_confidence >= 70) {
    lines.push('مستوى الثقة في البيانات السعرية مرتفع.');
  } else if (ctx.scores.pricing_confidence >= 45) {
    lines.push('مستوى الثقة في البيانات السعرية متوسط — يُنصح بالتحقق الميداني.');
  } else {
    lines.push('مستوى الثقة في البيانات السعرية منخفض — البيانات غير كافية لاتخاذ قرار نهائي.');
  }

  return {
    key: 'pricing_data',
    title: 'بيانات التسعير',
    content: lines.join('\n'),
    sort_order: 3,
  };
}

function generateRiskSection(data: InvestmentMemoData): GeneratedInsightSection {
  const ctx = data.market_context;
  const riskLevel = getRiskLevel(ctx.scores.risk_score);

  const lines = [
    `مستوى المخاطر: ${riskLevel} (${ctx.scores.risk_score}/100)`,
    '',
    'عوامل المخاطر:',
    '',
  ];

  // تحليل عوامل المخاطر
  if (ctx.scores.risk_score >= 60) {
    lines.push('- ارتفاع مؤشر المخاطر يتطلب حذراً اضافياً في تقييم الفرصة.');
  }

  if (ctx.market_phase === 'overheated') {
    lines.push('- السوق في حالة حمو زائد مما يزيد احتمالية التصحيح السعري.');
  }

  if (ctx.volume_change_pct < -20) {
    lines.push('- تراجع ملحوظ في حجم الصفقات قد يشير الى ضعف الطلب.');
  }

  if (ctx.scores.liquidity_score < 40) {
    lines.push('- السيولة المنخفضة قد تصعّب عملية الخروج عند الحاجة.');
  }

  if (ctx.scores.pricing_confidence < 50) {
    lines.push('- ثقة التسعير المنخفضة تعني عدم كفاية البيانات لتقدير دقيق.');
  }

  // عوامل ايجابية
  if (ctx.scores.risk_score < 40) {
    lines.push('');
    lines.push('عوامل مخففة:');
    lines.push('- مؤشر المخاطر المنخفض يعكس استقرار المنطقة.');
  }

  if (ctx.scores.liquidity_score >= 70) {
    lines.push('- السيولة العالية توفر مرونة في الخروج.');
  }

  return {
    key: 'risk_assessment',
    title: 'تقييم المخاطر',
    content: lines.join('\n'),
    sort_order: 4,
  };
}

function generateROISection(data: InvestmentMemoData): GeneratedInsightSection {
  const ctx = data.market_context;
  const annualReturn = data.expected_annual_return_pct;
  const holdingMonths = data.holding_period_months;
  const totalReturn = (annualReturn * holdingMonths) / 12;

  const lines = [
    'توقعات العائد على الاستثمار:',
    '',
    `- العائد السنوي المتوقع: ${annualReturn.toFixed(1)}%`,
    `- فترة الاحتفاظ المقترحة: ${holdingMonths} شهر`,
    `- العائد الاجمالي المتوقع: ${totalReturn.toFixed(1)}%`,
    '',
  ];

  if (annualReturn >= 15) {
    lines.push('العائد المتوقع جذاب ويتفوق على متوسط السوق.');
  } else if (annualReturn >= 8) {
    lines.push('العائد المتوقع معقول ومتوافق مع متوسط السوق.');
  } else {
    lines.push('العائد المتوقع محدود — يُنصح بمقارنة الفرصة مع بدائل اخرى.');
  }

  // مقارنة مع الاحياء المشابهة
  if (data.comparable_neighborhoods && data.comparable_neighborhoods.length > 0) {
    lines.push('');
    lines.push('مقارنة مع احياء مشابهة:');
    lines.push('');
    for (const comp of data.comparable_neighborhoods) {
      const phaseLabel = MARKET_PHASE_LABELS[comp.market_phase] ?? comp.market_phase;
      lines.push(
        `- ${comp.name_ar}: الدرجة ${comp.overall_score} | السعر ${formatNumber(comp.avg_price)} ريال/م² | المرحلة: ${phaseLabel}`,
      );
    }
  }

  return {
    key: 'roi_projection',
    title: 'توقعات العائد',
    content: lines.join('\n'),
    sort_order: 5,
  };
}

function generateRecommendationSection(
  data: InvestmentMemoData,
): GeneratedInsightSection {
  const ctx = data.market_context;
  const recommendation = determineRecommendation(
    ctx.scores,
    ctx.market_phase,
    ctx.price_change_pct,
  );
  const recLabel = RECOMMENDATION_LABELS[recommendation];

  const lines = [`التوصية: ${recLabel}`, ''];

  switch (recommendation) {
    case 'strong_buy':
      lines.push(
        `حي ${ctx.neighborhood_name_ar} يمثل فرصة استثمارية قوية مدعومة بدرجات مرتفعة وبيئة سوقية مواتية. يُنصح بالتحرك السريع مع اجراء الفحص الميداني اللازم.`,
      );
      break;
    case 'buy':
      lines.push(
        `حي ${ctx.neighborhood_name_ar} يقدم فرصة استثمارية جيدة. يُنصح بالدخول مع مراقبة مستمرة للمؤشرات.`,
      );
      break;
    case 'hold':
      lines.push(
        `حي ${ctx.neighborhood_name_ar} في وضع مستقر. يُنصح بالاحتفاظ بالاستثمارات الحالية ومراقبة التطورات قبل اي قرار جديد.`,
      );
      break;
    case 'sell':
      lines.push(
        `حي ${ctx.neighborhood_name_ar} يواجه ضعفاً في الفرص او ارتفاعاً في المخاطر. يُنصح بتقليل الانكشاف والخروج التدريجي من المراكز الحالية.`,
      );
      break;
    case 'strong_sell':
      lines.push(
        `حي ${ctx.neighborhood_name_ar} لا يُنصح بالاستثمار فيه حالياً نظراً للمخاطر المرتفعة جداً وعلامات الحمو الزائد. يُنصح بالخروج من اي مراكز قائمة.`,
      );
      break;
  }

  if (data.additional_notes) {
    lines.push('');
    lines.push(`ملاحظات اضافية: ${data.additional_notes}`);
  }

  lines.push('');
  lines.push('تنويه: هذه التوصية مبنية على التحليل الكمي للبيانات المتاحة ولا تغني عن الفحص الميداني والاستشارة المتخصصة.');

  return {
    key: 'recommendation',
    title: 'التوصية النهائية',
    content: lines.join('\n'),
    sort_order: 6,
  };
}

// ============================================================================
// الدالة الرئيسية — Main Renderer
// ============================================================================

/**
 * توليد اقسام المذكرة الاستثمارية
 */
export function renderInvestmentMemo(
  data: InvestmentMemoData,
): GeneratedInsightSection[] {
  return [
    generateHeaderSection(data),
    generateScoringSection(data),
    generatePricingSection(data),
    generateRiskSection(data),
    generateROISection(data),
    generateRecommendationSection(data),
  ];
}

/**
 * توليد عنوان المذكرة الاستثمارية
 */
export function generateInvestmentMemoTitle(
  data: InvestmentMemoData,
): string {
  const ctx = data.market_context;
  const recommendation = determineRecommendation(
    ctx.scores,
    ctx.market_phase,
    ctx.price_change_pct,
  );
  const recLabel = RECOMMENDATION_LABELS[recommendation];
  return `مذكرة استثمارية: ${ctx.neighborhood_name_ar}، ${ctx.city_name_ar} — ${recLabel}`;
}
