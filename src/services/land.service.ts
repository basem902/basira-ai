/**
 * Basira AI - Land Assessment Service
 * خدمة مساعد الاستحواذ — تقييم الاراضي وحساب الجدوى
 */

import { createClient } from '@/lib/supabase/server'
import type { LandAssessment } from '@/types/database'
import type { FilterParams } from '@/types/common'
import type {
  LandAssessmentInput,
  LandAssessmentOutput,
  LandFinancialAnalysis,
} from '@/types/reports'
import type { ScoringOutput } from '@/types/scoring'

// ============================================================================
// قائمة التقييمات — Assessment Listings
// ============================================================================

/**
 * الحصول على قائمة تقييمات الاراضي لمنظمة
 */
export async function getLandAssessments(
  organizationId: string,
  filters?: FilterParams
): Promise<LandAssessment[]> {
  try {
    const supabase = await createClient()

    let query = supabase
      .from('land_assessments')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })

    if (filters?.neighborhood_id) {
      query = query.eq('neighborhood_id', filters.neighborhood_id)
    }
    if (filters?.status) {
      query = query.eq('status', filters.status)
    }
    if (filters?.search) {
      query = query.ilike('title', `%${filters.search}%`)
    }

    const { data, error } = await query

    if (error) throw error
    return data ?? []
  } catch (err) {
    console.error('[land.service] getLandAssessments failed:', err)
    throw new Error(
      `فشل جلب تقييمات الاراضي للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// تفاصيل التقييم — Assessment Details
// ============================================================================

/**
 * الحصول على تقييم ارض واحد بالمعرف ضمن نطاق المنظمة
 */
export async function getLandAssessmentById(
  id: string,
  organizationId: string
): Promise<LandAssessment> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('land_assessments')
      .select('*')
      .eq('id', id)
      .eq('organization_id', organizationId)
      .single()

    if (error) throw error
    return data
  } catch (err) {
    console.error('[land.service] getLandAssessmentById failed:', err)
    throw new Error(
      `فشل جلب تقييم الارض (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// انشاء تقييم — Create Assessment
// ============================================================================

/**
 * انشاء تقييم ارض جديد
 */
export async function createLandAssessment(
  organizationId: string,
  createdBy: string,
  input: LandAssessmentInput
): Promise<LandAssessment> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('land_assessments')
    .insert({
      organization_id: organizationId,
      created_by: createdBy,
      title: input.title,
      neighborhood_id: input.neighborhood_id,
      property_type_id: input.property_type_id ?? null,
      area_sqm: input.area_sqm,
      asking_price: input.asking_price ?? null,
      input_data: {
        proposed_use: input.proposed_use,
        proposed_units: input.proposed_units,
        construction_cost_per_sqm: input.construction_cost_per_sqm,
        building_ratio: input.building_ratio,
        max_floors: input.max_floors,
        notes: input.notes,
      },
      status: 'pending',
    })
    .select()
    .single()

  if (error) throw error
  return data
}

// ============================================================================
// حساب الجدوى — Feasibility Calculation
// ============================================================================

/**
 * حساب جدوى استحواذ بناء على بيانات السوق والمدخلات
 *
 * يجلب الدرجات والاسعار المقارنة ويحسب القيمة العادلة والعائد المتوقع
 */
export async function calculateFeasibility(
  input: LandAssessmentInput,
  organizationId: string
): Promise<LandAssessmentOutput> {
  const supabase = await createClient()

  // 1. جلب درجات الحي (مفلترة بالمنظمة)
  const { data: scores } = await supabase
    .from('area_scores')
    .select('*')
    .eq('neighborhood_id', input.neighborhood_id)
    .eq('organization_id', organizationId)
    .order('calculated_at', { ascending: false })
    .limit(1)
    .single()

  // 2. جلب مرحلة السوق (مفلترة بالمنظمة)
  const { data: phaseData } = await supabase
    .from('area_market_phases')
    .select('phase')
    .eq('neighborhood_id', input.neighborhood_id)
    .eq('organization_id', organizationId)
    .single()

  const marketPhase = phaseData?.phase ?? 'stable'

  // 3. جلب بيانات الاسعار المقارنة (مفلترة بالمنظمة)
  const { data: transactions } = await supabase
    .from('market_transactions')
    .select('price_per_sqm')
    .eq('neighborhood_id', input.neighborhood_id)
    .eq('organization_id', organizationId)
    .order('transaction_date', { ascending: false })
    .limit(50)

  const prices = (transactions ?? [])
    .map((t) => t.price_per_sqm)
    .filter((p): p is number => p != null && p > 0)

  const avgPricePerSqm = prices.length > 0
    ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
    : 0

  // 4. حساب القيمة العادلة
  const fairPricePerSqm = avgPricePerSqm
  const fairValue = Math.round(fairPricePerSqm * input.area_sqm)

  // 5. حساب الفرق عن السعر المطلوب
  const priceGapPct = input.asking_price
    ? Math.round(((input.asking_price - fairValue) / fairValue) * 100 * 10) / 10
    : null

  // 6. حساب التحليل المالي
  let financialAnalysis: LandFinancialAnalysis | null = null
  if (input.construction_cost_per_sqm && input.building_ratio) {
    const landCost = input.asking_price ?? fairValue
    const buildableArea = input.area_sqm * (input.building_ratio / 100) * (input.max_floors ?? 1)
    const constructionCost = Math.round(buildableArea * input.construction_cost_per_sqm)
    const totalCost = landCost + constructionCost

    // تقدير سعر البيع بعد البناء (علاوة 20-40% حسب مرحلة السوق)
    const premiumMap: Record<string, number> = {
      rising: 0.40,
      early_opportunity: 0.35,
      stable: 0.30,
      overheated: 0.20,
      weak: 0.15,
    }
    const premium = premiumMap[marketPhase] ?? 0.25
    const expectedSalePricePerSqm = Math.round(avgPricePerSqm * (1 + premium))
    const expectedRevenue = Math.round(buildableArea * expectedSalePricePerSqm)
    const netProfit = expectedRevenue - totalCost
    const roiPct = totalCost > 0 ? Math.round((netProfit / totalCost) * 100 * 10) / 10 : 0
    const paybackMonths = netProfit > 0
      ? Math.round((totalCost / (netProfit / 24)) * 10) / 10
      : 0

    financialAnalysis = {
      land_cost: landCost,
      construction_cost: constructionCost,
      total_cost: totalCost,
      expected_revenue: expectedRevenue,
      net_profit: netProfit,
      roi_pct: roiPct,
      payback_period_months: paybackMonths,
      expected_sale_price_per_sqm: expectedSalePricePerSqm,
    }
  }

  // 7. تحديد التوصية
  const recommendation = determineRecommendation(priceGapPct, financialAnalysis, marketPhase)

  const scoringOutput: ScoringOutput = {
    overall_score: scores?.overall_score ?? 0,
    opportunity_score: scores?.opportunity_score ?? 0,
    risk_score: scores?.risk_score ?? 0,
    liquidity_score: scores?.liquidity_score ?? 0,
    momentum_score: scores?.momentum_score ?? 0,
    pricing_confidence: scores?.pricing_confidence ?? 0,
  }

  // 8. تحليل نقاط القوة والضعف والمخاطر
  const strengths: string[] = []
  const weaknesses: string[] = []
  const risks: string[] = []

  if (scoringOutput.opportunity_score > 60) strengths.push('درجة فرصة مرتفعة')
  if (scoringOutput.liquidity_score > 60) strengths.push('سيولة سوقية جيدة')
  if (scoringOutput.momentum_score > 60) strengths.push('زخم سوق ايجابي')
  if (priceGapPct !== null && priceGapPct < -5) strengths.push('السعر المطلوب اقل من القيمة العادلة')

  if (scoringOutput.liquidity_score < 30) weaknesses.push('سيولة سوقية منخفضة')
  if (scoringOutput.pricing_confidence < 40) weaknesses.push('ثقة تسعير ضعيفة')
  if (priceGapPct !== null && priceGapPct > 10) weaknesses.push('السعر المطلوب اعلى من القيمة العادلة')

  if (scoringOutput.risk_score > 60) risks.push('مستوى مخاطر مرتفع')
  if (marketPhase === 'overheated') risks.push('السوق في مرحلة محمومة — خطر تصحيح')
  if (marketPhase === 'weak') risks.push('السوق ضعيف — بطء في البيع المتوقع')

  const recommendationLabels: Record<string, string> = {
    buy: 'شراء',
    negotiate: 'تفاوض',
    avoid: 'تجنب',
    hold: 'انتظار',
  }

  return {
    fair_value: fairValue,
    fair_price_per_sqm: fairPricePerSqm,
    price_gap_pct: priceGapPct,
    recommendation: recommendation as 'buy' | 'negotiate' | 'avoid' | 'hold',
    recommendation_ar: recommendationLabels[recommendation] ?? 'غير محدد',
    scores: scoringOutput,
    market_phase: marketPhase as LandAssessmentOutput['market_phase'],
    financial_analysis: financialAnalysis,
    summary_ar: `تقييم ارض بمساحة ${input.area_sqm} م\u00b2 في حي ${input.neighborhood_id}. القيمة العادلة المقدرة ${fairValue.toLocaleString()} ريال (${fairPricePerSqm.toLocaleString()} ريال/م\u00b2). التوصية: ${recommendationLabels[recommendation] ?? recommendation}.`,
    strengths,
    weaknesses,
    risks,
  }
}

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * تحديد التوصية بناء على التحليل
 */
function determineRecommendation(
  priceGapPct: number | null,
  financialAnalysis: LandFinancialAnalysis | null,
  marketPhase: string
): string {
  // اذا كان السعر اقل من القيمة العادلة بنسبة كبيرة
  if (priceGapPct !== null && priceGapPct < -10) return 'buy'

  // اذا كان العائد مرتفع
  if (financialAnalysis && financialAnalysis.roi_pct > 25) return 'buy'

  // اذا كان السوق محموم
  if (marketPhase === 'overheated') return 'avoid'

  // اذا كان السوق ضعيف
  if (marketPhase === 'weak') return 'hold'

  // اذا كان السعر اعلى من القيمة العادلة
  if (priceGapPct !== null && priceGapPct > 15) return 'avoid'

  // اذا كان هناك مجال للتفاوض
  if (priceGapPct !== null && priceGapPct > 0) return 'negotiate'

  // اذا كان العائد متوسط
  if (financialAnalysis && financialAnalysis.roi_pct > 10) return 'negotiate'

  return 'hold'
}
