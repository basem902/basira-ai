/**
 * Basira AI - Simulator Service
 * خدمة محاكي السيناريوهات — انشاء وتشغيل محاكاة سيناريوهات السوق
 */

import { createClient } from '@/lib/supabase/server'
import type { ScenarioSimulation } from '@/types/database'
import { toJsonb } from '@/types/database'
import type { FilterParams } from '@/types/common'
import type {
  SimulationScenario,
  SimulationResult,
  SimulationParameters,
  MonthlyProjection,
} from '@/types/reports'
import type { ScoringOutput, MarketPhase } from '@/types/scoring'

// ============================================================================
// قائمة المحاكاة — Simulation Listings
// ============================================================================

/**
 * الحصول على قائمة المحاكاة لمنظمة
 */
export async function getSimulations(
  organizationId: string,
  filters?: FilterParams
): Promise<ScenarioSimulation[]> {
  try {
    const supabase = await createClient()

    let query = supabase
      .from('scenario_simulations')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })

    if (filters?.neighborhood_id) {
      query = query.eq('neighborhood_id', filters.neighborhood_id)
    }
    if (filters?.search) {
      query = query.ilike('title', `%${filters.search}%`)
    }

    const { data, error } = await query

    if (error) throw error
    return data ?? []
  } catch (err) {
    console.error('[simulator.service] getSimulations failed:', err)
    throw new Error(
      `فشل جلب قائمة المحاكاة للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// تفاصيل المحاكاة — Simulation Details
// ============================================================================

/**
 * الحصول على محاكاة واحدة بالمعرف ضمن نطاق المنظمة
 */
export async function getSimulationById(
  id: string,
  organizationId: string
): Promise<ScenarioSimulation> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('scenario_simulations')
      .select('*')
      .eq('id', id)
      .eq('organization_id', organizationId)
      .single()

    if (error) throw error
    return data
  } catch (err) {
    console.error('[simulator.service] getSimulationById failed:', err)
    throw new Error(
      `فشل جلب المحاكاة (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// ادارة المحاكاة — Simulation Management
// ============================================================================

/**
 * انشاء محاكاة جديدة (بدون تشغيل)
 */
export async function createSimulation(
  organizationId: string,
  createdBy: string,
  scenario: SimulationScenario
): Promise<ScenarioSimulation> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('scenario_simulations')
      .insert({
        organization_id: organizationId,
        created_by: createdBy,
        title: scenario.title,
        neighborhood_id: scenario.neighborhood_id,
        property_type_id: scenario.property_type_id ?? null,
        scenario_params: toJsonb(scenario.parameters),
        results: null,
      })
      .select()
      .single()

    if (error) throw error
    return data
  } catch (err) {
    console.error('[simulator.service] createSimulation failed:', err)
    throw new Error(
      `فشل انشاء محاكاة للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * حذف محاكاة ضمن نطاق المنظمة
 */
export async function deleteSimulation(
  id: string,
  organizationId: string
): Promise<void> {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('scenario_simulations')
      .delete()
      .eq('id', id)
      .eq('organization_id', organizationId)

    if (error) throw error
  } catch (err) {
    console.error('[simulator.service] deleteSimulation failed:', err)
    throw new Error(
      `فشل حذف المحاكاة (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// تشغيل المحاكاة — Run Simulation
// ============================================================================

/**
 * تشغيل محاكاة سيناريو وحساب النتائج
 *
 * يجلب بيانات السوق الحالية ويطبق معاملات السيناريو
 * لتوقع الاسعار والدرجات المستقبلية
 */
export async function runSimulation(
  simulationId: string,
  organizationId: string,
  params: SimulationScenario
): Promise<SimulationResult> {
  try {
  const supabase = await createClient()

  // 0. التحقق من ملكية المحاكاة للمنظمة
  const { data: ownedSim, error: ownedError } = await supabase
    .from('scenario_simulations')
    .select('id')
    .eq('id', simulationId)
    .eq('organization_id', organizationId)
    .single()

  if (ownedError || !ownedSim) {
    throw new Error('المحاكاة غير موجودة او لا تخص هذه المنظمة')
  }

  // 1. جلب البيانات الحالية (مفلترة بالمنظمة)
  const { data: currentScores } = await supabase
    .from('area_scores')
    .select('*')
    .eq('neighborhood_id', params.neighborhood_id)
    .eq('organization_id', organizationId)
    .order('calculated_at', { ascending: false })
    .limit(1)
    .single()

  const { data: currentPhase } = await supabase
    .from('area_market_phases')
    .select('phase')
    .eq('neighborhood_id', params.neighborhood_id)
    .eq('organization_id', organizationId)
    .single()

  const { data: transactions } = await supabase
    .from('market_transactions')
    .select('price_per_sqm, transaction_date')
    .eq('neighborhood_id', params.neighborhood_id)
    .eq('organization_id', organizationId)
    .order('transaction_date', { ascending: false })
    .limit(50)

  const prices = (transactions ?? [])
    .map((t) => t.price_per_sqm)
    .filter((p): p is number => p != null && p > 0)

  const currentAvgPrice = prices.length > 0
    ? prices.reduce((a, b) => a + b, 0) / prices.length
    : 0

  const baseScores: ScoringOutput = {
    overall_score: currentScores?.overall_score ?? 50,
    opportunity_score: currentScores?.opportunity_score ?? 50,
    risk_score: currentScores?.risk_score ?? 50,
    liquidity_score: currentScores?.liquidity_score ?? 50,
    momentum_score: currentScores?.momentum_score ?? 50,
    pricing_confidence: currentScores?.pricing_confidence ?? 50,
  }

  // 2. تطبيق معاملات السيناريو
  const result = calculateProjection(
    currentAvgPrice,
    baseScores,
    currentPhase?.phase ?? 'stable',
    params.parameters
  )

  // 3. حفظ النتائج
  const { error: updateError } = await supabase
    .from('scenario_simulations')
    .update({
      results: toJsonb(result),
      updated_at: new Date().toISOString(),
    })
    .eq('id', simulationId)
    .eq('organization_id', organizationId)

  if (updateError) throw updateError

  return {
    ...result,
    scenario: params,
  }
  } catch (err) {
    console.error('[simulator.service] runSimulation failed:', err)
    throw new Error(
      `فشل تشغيل المحاكاة (${simulationId}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * حساب التوقعات المستقبلية بناء على معاملات السيناريو
 */
function calculateProjection(
  currentPrice: number,
  baseScores: ScoringOutput,
  currentPhase: string,
  params: SimulationParameters
): Omit<SimulationResult, 'scenario'> {
  const months = params.period_months
  const priceChangePct = params.price_change_pct ?? 0
  const supplyChangePct = params.supply_change_pct ?? 0
  const demandChangePct = params.demand_change_pct ?? 0

  // حساب التغير الشهري المركب
  const netDemandEffect = (demandChangePct - supplyChangePct) / 100
  const monthlyPriceChange = Math.pow(1 + priceChangePct / 100, 1 / months) - 1
  const monthlyEffect = monthlyPriceChange + (netDemandEffect / months)

  // توليد التوقعات الشهرية
  const monthlyProjections: MonthlyProjection[] = []
  let projectedPrice = currentPrice

  for (let i = 1; i <= months; i++) {
    projectedPrice = projectedPrice * (1 + monthlyEffect)

    // حساب حدود الثقة (يتسع النطاق مع الوقت)
    const uncertaintyFactor = Math.sqrt(i) * 0.03
    const upperBound = Math.round(projectedPrice * (1 + uncertaintyFactor))
    const lowerBound = Math.round(projectedPrice * (1 - uncertaintyFactor))

    // حجم الصفقات المتوقع
    const volumeChange = 1 + (demandChangePct / 100 - supplyChangePct / 200) / months * i
    const projectedVolume = Math.round(Math.max(0, 50 * volumeChange))

    const date = new Date()
    date.setMonth(date.getMonth() + i)
    const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

    monthlyProjections.push({
      month: monthStr,
      projected_price: Math.round(projectedPrice),
      upper_bound: upperBound,
      lower_bound: lowerBound,
      projected_volume: projectedVolume,
    })
  }

  const finalPrice = Math.round(projectedPrice)
  const totalChangePct = currentPrice > 0
    ? Math.round(((finalPrice - currentPrice) / currentPrice) * 100 * 10) / 10
    : 0

  // تعديل الدرجات بناء على السيناريو
  const projectedScores = projectScores(baseScores, totalChangePct, netDemandEffect)
  const projectedPhase = projectPhase(projectedScores)

  // حساب مستوى الثقة (يقل مع طول الفترة)
  const confidence = Math.max(10, Math.round(90 - months * 2))

  // تحذيرات
  const warnings: string[] = []
  if (months > 24) warnings.push('التوقعات لفترات اطول من سنتين تحمل درجة عالية من عدم اليقين')
  if (Math.abs(priceChangePct) > 30) warnings.push('نسبة التغير المطلوبة كبيرة جدا وقد لا تكون واقعية')
  if (confidence < 30) warnings.push('مستوى الثقة في التوقعات منخفض')

  const phaseLabels: Record<string, string> = {
    rising: 'صاعد',
    stable: 'مستقر',
    overheated: 'محموم',
    weak: 'ضعيف',
    early_opportunity: 'فرصة مبكرة',
  }

  return {
    projected_price: finalPrice,
    projected_change_pct: totalChangePct,
    projected_scores: projectedScores,
    projected_phase: projectedPhase as MarketPhase,
    monthly_projections: monthlyProjections,
    confidence,
    summary_ar: `في حالة تحقق هذا السيناريو خلال ${months} شهر، يتوقع ان يبلغ متوسط السعر ${finalPrice.toLocaleString()} ريال/م\u00b2 (تغير ${totalChangePct > 0 ? '+' : ''}${totalChangePct}%). المرحلة المتوقعة: ${phaseLabels[projectedPhase] ?? projectedPhase}. مستوى الثقة: ${confidence}%.`,
    warnings,
  }
}

/**
 * تعديل الدرجات بناء على تغيرات السيناريو
 */
function projectScores(
  base: ScoringOutput,
  priceChangePct: number,
  demandEffect: number
): ScoringOutput {
  const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)))

  // الزخم يتاثر بتغير السعر
  const momentumDelta = priceChangePct * 0.5
  // الفرصة تتحسن مع ارتفاع الطلب
  const opportunityDelta = demandEffect * 30
  // المخاطر ترتفع مع التغيرات الكبيرة
  const riskDelta = Math.abs(priceChangePct) * 0.3
  // السيولة تتاثر بالطلب
  const liquidityDelta = demandEffect * 20

  return {
    overall_score: clamp(base.overall_score + momentumDelta * 0.3 + opportunityDelta * 0.2),
    opportunity_score: clamp(base.opportunity_score + opportunityDelta),
    risk_score: clamp(base.risk_score + riskDelta),
    liquidity_score: clamp(base.liquidity_score + liquidityDelta),
    momentum_score: clamp(base.momentum_score + momentumDelta),
    pricing_confidence: clamp(base.pricing_confidence - Math.abs(priceChangePct) * 0.2),
  }
}

/**
 * استنتاج مرحلة السوق المتوقعة
 */
function projectPhase(scores: ScoringOutput): string {
  const { momentum_score, overall_score, risk_score, liquidity_score } = scores

  if (momentum_score > 80 && risk_score > 70) return 'overheated'
  if (momentum_score > 70 && overall_score > 60) return 'rising'
  if (momentum_score < 30 && liquidity_score < 40) return 'weak'
  if (momentum_score >= 50 && momentum_score <= 70 && overall_score < 50) return 'early_opportunity'
  return 'stable'
}
