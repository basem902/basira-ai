/**
 * البيانات النموذجية — مذكرات الاستثمار
 * 3 مذكرات استثمارية عن احياء جدة — محتوى عربي مفصل
 */

import type { InvestmentMemo } from '@/types/database';
import { NEIGHBORHOOD_IDS } from './neighborhoods';
import { PROPERTY_TYPE_IDS } from './property-types';

/** معرفات ثابتة */
const ORG_ID = 'org-demo-001';
const CREATOR_ID = 'user-demo-001';

export const SEED_MEMOS: Omit<InvestmentMemo, 'id' | 'created_at' | 'updated_at'>[] = [
  // =========================================================================
  // 1. مذكرة حي الشاطئ — فرصة دخول
  // =========================================================================
  {
    organization_id: ORG_ID,
    created_by: CREATOR_ID,
    title: 'مذكرة استثمارية: حي الشاطئ — فرصة دخول',
    content: `ملخص الفرصة:
يُقدم حي الشاطئ في شمال جدة فرصة استثمارية مميزة في قطاع العقارات السكنية الفاخرة. يحتل الحي المرتبة الأولى في تصنيف أحياء جدة بدرجة كلية 82/100 ومرحلة سوق صاعدة. الموقع الاستثنائي على كورنيش جدة الشمالي يمنح العقارات في هذا الحي قيمة مضافة دائمة.

تحليل السوق:
يبلغ متوسط سعر المتر المربع للأراضي السكنية 7,385 ريالًا مع اتجاه صاعد بنسبة 12% خلال الأشهر الستة الماضية. تتميز الشقق الفاخرة بأسعار تتراوح بين 10,000 و11,000 ريال/م² مع طلب مستمر من المشترين ذوي الملاءة المالية العالية. حجم المعاملات مرتفع ومستقر مما يعكس سيولة ممتازة في السوق.

المخاطر والتخفيف:
المخاطر الرئيسية محدودة — أبرزها احتمال زيادة المعروض العقاري مع اكتمال مشاريع قيد الإنشاء، لكن الطلب المتنامي والموقع المتميز يُخففان من هذا الأثر. مؤشر المخاطر منخفض عند 28 نقطة. يُنصح بتنويع أنواع العقارات بين أراضٍ وشقق لتقليل المخاطر.

التوصية:
الشراء — مع التركيز على الأراضي السكنية في الجزء الشمالي من الحي والشقق ذات الإطلالة البحرية المباشرة. حجم الاستثمار المقترح: 3-5 مليون ريال. العائد المتوقع: 15% خلال 12-18 شهرًا.`,
    type: 'acquisition',
    status: 'approved',
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SHATI,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    recommendation: 'buy',
    risk_level: 'medium',
    expected_roi: 15,
    investment_amount: 5_000_000,
    financial_data: {
      recommendation: 'buy',
      risk_level: 'medium',
      expected_roi_percent: 15,
      investment_horizon_months: 18,
      suggested_budget_sar: { min: 3_000_000, max: 5_000_000 },
      current_avg_price_sqm: 7_385,
      price_trend_6m_percent: 12,
      liquidity_score: 85,
      key_metrics: {
        cap_rate: 5.8,
        rental_yield: 6.5,
        price_to_income_ratio: 22,
      },
    },
    metadata: {
      analyst: 'فريق التحليل العقاري',
      review_date: '2025-03-10',
      confidence_level: 'high',
      comparable_transactions: 12,
    },
  },

  // =========================================================================
  // 2. مذكرة أبحر الشمالية — تطوير سكني
  // =========================================================================
  {
    organization_id: ORG_ID,
    created_by: CREATOR_ID,
    title: 'مذكرة استثمارية: أبحر الشمالية — تطوير سكني',
    content: `ملخص الفرصة:
يُمثل حي أبحر الشمالية الفرصة الاستثمارية الأبرز في سوق جدة العقاري حاليًا. بدرجة كلية 78/100 ومرحلة سوق صاعدة، يجمع الحي بين مؤشرات نمو قوية وأسعار تظل أقل من الأحياء الساحلية المجاورة بنسبة 25-30%. توفر مساحات الأراضي الفضاء فرصة فريدة لمشاريع التطوير السكني.

تحليل السوق:
متوسط سعر المتر المربع للأراضي السكنية يبلغ 6,000 ريال — أقل بنسبة 19% من حي الشاطئ المجاور. الزخم إيجابي قوي بـ 76 نقطة مع تسارع في وتيرة المعاملات. يتميز الحي بطلب متنامٍ على الفلل والمجمعات السكنية الحديثة من الأسر الشابة.

مشروع التطوير المقترح:
تطوير مجمع سكني مسور يضم 20-30 فيلا على أرض بمساحة 10,000-15,000 م². تكلفة الأرض المتوقعة: 60-90 مليون ريال. تكلفة البناء: 4,000-5,000 ريال/م². سعر البيع المتوقع: 8,000-9,000 ريال/م². هامش الربح الصافي المتوقع: 20-25%.

المخاطر والتخفيف:
المخاطر منخفضة عند 30 نقطة. أبرز المخاطر: تأخر اكتمال مشاريع البنية التحتية وزيادة المعروض من مشاريع منافسة. التخفيف: اختيار موقع قريب من الطرق الرئيسية المكتملة والتركيز على شريحة سعرية محددة.

التوصية:
شراء قوي — أبحر الشمالية تمثل أفضل نسبة عائد إلى مخاطر في سوق جدة. الأفق الزمني: 24 شهرًا. العائد المتوقع على الاستثمار: 22%.`,
    type: 'development',
    status: 'approved',
    neighborhood_id: NEIGHBORHOOD_IDS.OBHUR,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    recommendation: 'strong_buy',
    risk_level: 'low',
    expected_roi: 22,
    investment_amount: 15_000_000,
    financial_data: {
      recommendation: 'strong_buy',
      risk_level: 'low',
      expected_roi_percent: 22,
      investment_horizon_months: 24,
      suggested_budget_sar: { min: 8_000_000, max: 15_000_000 },
      current_avg_price_sqm: 6_000,
      price_trend_6m_percent: 10,
      liquidity_score: 70,
      development_metrics: {
        land_cost_sqm: 6_000,
        construction_cost_sqm: 4_500,
        expected_selling_price_sqm: 8_500,
        gross_margin_percent: 25,
        net_margin_percent: 22,
        breakeven_months: 18,
      },
    },
    metadata: {
      analyst: 'فريق التحليل العقاري',
      review_date: '2025-03-05',
      confidence_level: 'high',
      comparable_projects: 5,
    },
  },

  // =========================================================================
  // 3. مذكرة الروضة — فرصة مبكرة
  // =========================================================================
  {
    organization_id: ORG_ID,
    created_by: CREATOR_ID,
    title: 'مذكرة استثمارية: الروضة — فرصة مبكرة',
    content: `ملخص الفرصة:
يُصنف حي الروضة في مرحلة "فرصة مبكرة" بدرجة كلية 65/100. رغم أن المؤشرات الحالية أقل من المتوسط العام، إلا أن تركيبة الدرجات تكشف عن إمكانات نمو مخفية: درجة الفرصة مرتفعة عند 72 نقطة بينما الأسعار أقل من الأحياء المجاورة بـ 20-25%.

تحليل السوق:
متوسط سعر المتر المربع للأراضي السكنية يبلغ 3,111 ريال — أقل بكثير من متوسط وسط جدة البالغ 4,200 ريال. أسعار الشقق تتراوح حول 5,200 ريال/م². حجم المعاملات متواضع لكن بوتيرة متزايدة خلال الأشهر الأخيرة.

نقاط القوة: الموقع المركزي في وسط جدة مع بنية تحتية جيدة وقرب من المحاور الرئيسية. توفر خدمات تعليمية وصحية. أسعار دخول منخفضة تُتيح هامش أمان واسعًا.

نقاط الضعف: سيولة منخفضة نسبيًا (55 نقطة) مما يعني وقت أطول لإتمام عمليات البيع. الحي لم يصل بعد إلى مرحلة الزخم القوي مما يتطلب صبرًا من المستثمرين.

التوصية:
الاحتفاظ والمراقبة — فرصة مناسبة للمستثمرين الذين يملكون أفقًا زمنيًا طويلًا (18-36 شهرًا). التركيز على شراء أراضٍ سكنية بأسعار أقل من 3,500 ريال/م². العائد المتوقع: 12% خلال 24 شهرًا مع إمكانية أعلى عند تحقق عوامل النمو.`,
    type: 'acquisition',
    status: 'in_review',
    neighborhood_id: NEIGHBORHOOD_IDS.AL_RAWDAH,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    recommendation: 'hold',
    risk_level: 'medium',
    expected_roi: 12,
    investment_amount: 3_000_000,
    financial_data: {
      recommendation: 'hold',
      risk_level: 'medium',
      expected_roi_percent: 12,
      investment_horizon_months: 24,
      suggested_budget_sar: { min: 1_000_000, max: 3_000_000 },
      current_avg_price_sqm: 3_111,
      price_trend_6m_percent: 4,
      liquidity_score: 55,
      key_metrics: {
        discount_to_peers_percent: 25,
        opportunity_score: 72,
        target_entry_price_sqm: 3_500,
      },
    },
    metadata: {
      analyst: 'فريق التحليل العقاري',
      review_date: '2025-03-12',
      confidence_level: 'moderate',
      comparable_transactions: 8,
    },
  },
];
