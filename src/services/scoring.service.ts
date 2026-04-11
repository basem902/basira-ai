/**
 * Basira AI - Scoring Service
 * خدمة التقييم — درجات الاحياء وتاريخ التقييم واعادة الحساب
 */

import { createClient } from '@/lib/supabase/server'
import type { AreaScore, AreaMarketPhase } from '@/types/database'
import type { FilterParams, DateRange } from '@/types/common'
import type { ScoringOutput, NeighborhoodScorecard } from '@/types/scoring'

// ============================================================================
// درجات الحي — Area Scores
// ============================================================================

/**
 * الحصول على احدث درجات حي معين
 */
export async function getAreaScores(neighborhoodId: string): Promise<AreaScore | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('area_scores')
      .select('*')
      .eq('neighborhood_id', neighborhoodId)
      .order('calculated_at', { ascending: false })
      .limit(1)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data ?? null
  } catch (err) {
    console.error('[scoring.service] getAreaScores failed:', err)
    throw new Error(
      `فشل جلب درجات الحي (${neighborhoodId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * الحصول على احدث الدرجات لجميع الاحياء في منظمة مع فلاتر
 */
export async function getLatestScores(
  organizationId: string,
  filters?: FilterParams
): Promise<(AreaScore & { neighborhood: { name: string; name_ar: string } })[]> {
  try {
    const supabase = await createClient()

    let query = supabase
      .from('area_scores')
      .select(`
        *,
        neighborhood:neighborhoods (name, name_ar, city_id, district_id)
      `)
      .eq('organization_id', organizationId)
      .order('calculated_at', { ascending: false })

    if (filters?.neighborhood_id) {
      query = query.eq('neighborhood_id', filters.neighborhood_id)
    }

    if (filters?.score_min !== undefined) {
      query = query.gte('overall_score', filters.score_min)
    }

    if (filters?.score_max !== undefined) {
      query = query.lte('overall_score', filters.score_max)
    }

    const { data, error } = await query

    if (error) throw error

    // ازالة التكرارات — الابقاء على الاحدث لكل حي
    const rows = data ?? []
    const latestByNeighborhood = new Map<string, (typeof rows)[number]>()
    for (const score of rows) {
      if (!latestByNeighborhood.has(score.neighborhood_id)) {
        latestByNeighborhood.set(score.neighborhood_id, score)
      }
    }

    return Array.from(latestByNeighborhood.values()) as (AreaScore & {
      neighborhood: { name: string; name_ar: string }
    })[]
  } catch (err) {
    console.error('[scoring.service] getLatestScores failed:', err)
    throw new Error(
      `فشل جلب احدث الدرجات للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// اعادة حساب الدرجات — Recalculate Scores
// ============================================================================

/**
 * اعادة حساب درجات حي معين باستخدام محرك التقييم
 *
 * يقرأ بيانات السوق الحالية ويحسب الدرجات الست الجديدة
 * ثم يحفظ النتائج في area_scores ويحدث مرحلة السوق
 */
export async function recalculateScores(
  neighborhoodId: string,
  organizationId: string
): Promise<AreaScore> {
  try {
    const supabase = await createClient()

    // 1. جلب بيانات السوق للحي
    const { data: metrics, error: metricsError } = await supabase
      .from('market_metrics_daily')
      .select('*')
      .eq('neighborhood_id', neighborhoodId)
      .order('date', { ascending: false })
      .limit(90)

    if (metricsError) throw metricsError

    // 2. جلب الصفقات الاخيرة
    const { data: transactions, error: txError } = await supabase
      .from('market_transactions')
      .select('*')
      .eq('neighborhood_id', neighborhoodId)
      .eq('organization_id', organizationId)
      .order('transaction_date', { ascending: false })
      .limit(200)

    if (txError) throw txError

    // 3. حساب الدرجات من البيانات المتاحة
    const scores = computeScoresFromData(metrics ?? [], transactions ?? [])

    // 4. حفظ الدرجات الجديدة
    const { data: newScore, error: insertError } = await supabase
      .from('area_scores')
      .insert({
        neighborhood_id: neighborhoodId,
        organization_id: organizationId,
        ...scores,
        calculated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (insertError) throw insertError

    // 5. تحديث مرحلة السوق
    const phase = deriveMarketPhase(scores)
    const { error: phaseError } = await supabase
      .from('area_market_phases')
      .upsert(
        {
          neighborhood_id: neighborhoodId,
          organization_id: organizationId,
          phase,
          confidence: scores.pricing_confidence,
          started_at: new Date().toISOString(),
        },
        { onConflict: 'neighborhood_id,organization_id' }
      )

    if (phaseError) throw phaseError

    return newScore
  } catch (err) {
    console.error('[scoring.service] recalculateScores failed:', err)
    throw new Error(
      `فشل اعادة حساب درجات الحي (${neighborhoodId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// تاريخ الدرجات — Score History
// ============================================================================

/**
 * الحصول على تاريخ درجات حي في فترة زمنية
 */
export async function getScoreHistory(
  neighborhoodId: string,
  dateRange?: DateRange
): Promise<AreaScore[]> {
  try {
    const supabase = await createClient()

    let query = supabase
      .from('area_scores')
      .select('*')
      .eq('neighborhood_id', neighborhoodId)
      .order('calculated_at', { ascending: true })

    if (dateRange?.from) {
      query = query.gte('calculated_at', dateRange.from)
    }
    if (dateRange?.to) {
      query = query.lte('calculated_at', dateRange.to)
    }

    const { data, error } = await query

    if (error) throw error
    return data ?? []
  } catch (err) {
    console.error('[scoring.service] getScoreHistory failed:', err)
    throw new Error(
      `فشل جلب تاريخ درجات الحي (${neighborhoodId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * الحصول على مرحلة السوق لحي معين
 */
export async function getMarketPhase(
  neighborhoodId: string,
  organizationId: string
): Promise<AreaMarketPhase | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('area_market_phases')
      .select('*')
      .eq('neighborhood_id', neighborhoodId)
      .eq('organization_id', organizationId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data ?? null
  } catch (err) {
    console.error('[scoring.service] getMarketPhase failed:', err)
    throw new Error(
      `فشل جلب مرحلة السوق للحي (${neighborhoodId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * حساب الدرجات الست من بيانات السوق
 * هذه نسخة مبسطة — سيتم استبدالها بمحرك التقييم الكامل
 */
function computeScoresFromData(
  metrics: Record<string, unknown>[],
  transactions: Record<string, unknown>[]
): ScoringOutput {
  const txCount = transactions.length
  const hasData = txCount > 0

  if (!hasData) {
    return {
      overall_score: 0,
      opportunity_score: 0,
      risk_score: 0,
      liquidity_score: 0,
      momentum_score: 0,
      pricing_confidence: 0,
    }
  }

  // حساب مؤشرات اساسية من الصفقات
  const prices = transactions
    .map((t) => Number(t.price_per_sqm))
    .filter((p) => p > 0)

  const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length
  const recentPrices = prices.slice(0, Math.min(30, prices.length))
  const olderPrices = prices.slice(Math.min(30, prices.length))

  const recentAvg = recentPrices.length > 0
    ? recentPrices.reduce((a, b) => a + b, 0) / recentPrices.length
    : avgPrice
  const olderAvg = olderPrices.length > 0
    ? olderPrices.reduce((a, b) => a + b, 0) / olderPrices.length
    : avgPrice

  const priceChange = olderAvg > 0 ? ((recentAvg - olderAvg) / olderAvg) * 100 : 0

  // حساب التقلب
  const variance = prices.reduce((sum, p) => sum + Math.pow(p - avgPrice, 2), 0) / prices.length
  const stdDev = Math.sqrt(variance)
  const cv = avgPrice > 0 ? (stdDev / avgPrice) * 100 : 0

  // تعيين الدرجات (0-100)
  const momentum_score = Math.min(100, Math.max(0, 50 + priceChange * 2))
  const liquidity_score = Math.min(100, Math.max(0, (txCount / 200) * 100))
  const volatilityRaw = Math.min(100, Math.max(0, 100 - cv * 2))
  const risk_score = Math.min(100, Math.max(0, 100 - volatilityRaw))
  const opportunity_score = Math.min(100, Math.max(0, (momentum_score * 0.4 + (100 - risk_score) * 0.3 + liquidity_score * 0.3)))
  const pricing_confidence = Math.min(100, Math.max(0, liquidity_score * 0.5 + volatilityRaw * 0.5))
  const overall_score = Math.min(100, Math.max(0,
    momentum_score * 0.25 +
    liquidity_score * 0.20 +
    opportunity_score * 0.20 +
    (100 - risk_score) * 0.15 +
    pricing_confidence * 0.20
  ))

  return {
    overall_score: Math.round(overall_score),
    opportunity_score: Math.round(opportunity_score),
    risk_score: Math.round(risk_score),
    liquidity_score: Math.round(liquidity_score),
    momentum_score: Math.round(momentum_score),
    pricing_confidence: Math.round(pricing_confidence),
  }
}

/**
 * استنتاج مرحلة السوق من الدرجات
 */
function deriveMarketPhase(scores: ScoringOutput): string {
  const { momentum_score, overall_score, risk_score, liquidity_score } = scores
  const volatility = risk_score // استخدام المخاطر كتقدير للتقلب

  if (momentum_score > 80 && volatility > 70) return 'overheated'
  if (momentum_score > 70 && overall_score > 60) return 'rising'
  if (momentum_score < 30 && liquidity_score < 40) return 'weak'
  if (momentum_score >= 50 && momentum_score <= 70 && overall_score < 50) return 'early_opportunity'
  if (momentum_score >= 40 && momentum_score <= 60 && volatility < 40) return 'stable'

  return 'stable'
}
