/**
 * Basira AI - Pricing Service
 * خدمة التسعير — بيانات الاسعار وتاريخها والاشارات والمقارنات
 */

import { createClient } from '@/lib/supabase/server'
import type {
  MarketTransaction,
  MarketMetricsDaily,
  PricingSignal,
} from '@/types/database'
import type { DateRange } from '@/types/common'

// ============================================================================
// بيانات التسعير — Pricing Data
// ============================================================================

/**
 * الحصول على بيانات التسعير لحي ونوع عقار محددين ضمن نطاق المنظمة
 */
export async function getPricingData(
  neighborhoodId: string,
  organizationId: string,
  propertyTypeId?: string
): Promise<{
  avg_price_per_sqm: number
  median_price_per_sqm: number
  transaction_count: number
  latest_transactions: MarketTransaction[]
  metrics: MarketMetricsDaily[]
}> {
  try {
    const supabase = await createClient()

    // جلب الصفقات الاخيرة
    let txQuery = supabase
      .from('market_transactions')
      .select('*')
      .eq('neighborhood_id', neighborhoodId)
      .eq('organization_id', organizationId)
      .order('transaction_date', { ascending: false })
      .limit(50)

    if (propertyTypeId) {
      txQuery = txQuery.eq('property_type_id', propertyTypeId)
    }

    const { data: transactions, error: txError } = await txQuery
    if (txError) throw txError

    // جلب المقاييس اليومية
    let metricsQuery = supabase
      .from('market_metrics_daily')
      .select('*')
      .eq('neighborhood_id', neighborhoodId)
      .eq('organization_id', organizationId)
      .order('date', { ascending: false })
      .limit(90)

    if (propertyTypeId) {
      metricsQuery = metricsQuery.eq('property_type_id', propertyTypeId)
    }

    const { data: metrics, error: metricsError } = await metricsQuery
    if (metricsError) throw metricsError

    // حساب المتوسط والوسيط
    const prices = (transactions ?? [])
      .map((t) => t.price_per_sqm)
      .filter((p): p is number => p != null && p > 0)

    const avg_price_per_sqm =
      prices.length > 0
        ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
        : 0

    const sorted = [...prices].sort((a, b) => a - b)
    const median_price_per_sqm =
      sorted.length > 0
        ? sorted.length % 2 === 0
          ? Math.round(
              (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
            )
          : sorted[Math.floor(sorted.length / 2)]
        : 0

    return {
      avg_price_per_sqm,
      median_price_per_sqm,
      transaction_count: transactions?.length ?? 0,
      latest_transactions: transactions ?? [],
      metrics: metrics ?? [],
    }
  } catch (err) {
    console.error('[pricing.service] getPricingData failed:', err)
    throw new Error(
      `فشل جلب بيانات التسعير (حي=${neighborhoodId}, منظمة=${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// تاريخ الاسعار — Price History
// ============================================================================

/**
 * الحصول على تاريخ الاسعار لحي في فترة زمنية ضمن نطاق المنظمة
 */
export async function getPriceHistory(
  neighborhoodId: string,
  organizationId: string,
  dateRange?: DateRange,
  propertyTypeId?: string
): Promise<MarketMetricsDaily[]> {
  try {
    const supabase = await createClient()

    let query = supabase
      .from('market_metrics_daily')
      .select('*')
      .eq('neighborhood_id', neighborhoodId)
      .eq('organization_id', organizationId)
      .order('date', { ascending: true })

    if (propertyTypeId) {
      query = query.eq('property_type_id', propertyTypeId)
    }

    if (dateRange?.from) {
      query = query.gte('date', dateRange.from)
    }
    if (dateRange?.to) {
      query = query.lte('date', dateRange.to)
    }

    const { data, error } = await query

    if (error) throw error
    return data ?? []
  } catch (err) {
    console.error('[pricing.service] getPriceHistory failed:', err)
    throw new Error(
      `فشل جلب تاريخ الاسعار (حي=${neighborhoodId}, منظمة=${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// اشارات التسعير — Pricing Signals
// ============================================================================

/**
 * الحصول على اشارات التسعير لحي معين ضمن نطاق المنظمة
 */
export async function getPricingSignals(
  neighborhoodId: string,
  organizationId: string
): Promise<PricingSignal[]> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('pricing_signals')
      .select('*')
      .eq('neighborhood_id', neighborhoodId)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data ?? []
  } catch (err) {
    console.error('[pricing.service] getPricingSignals failed:', err)
    throw new Error(
      `فشل جلب اشارات التسعير (حي=${neighborhoodId}, منظمة=${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// التسعير المقارن — Comparable Pricing
// ============================================================================

/**
 * الحصول على بيانات التسعير المقارنة للاحياء المجاورة ضمن نطاق المنظمة
 */
export async function getComparablePricing(
  neighborhoodId: string,
  organizationId: string
): Promise<
  {
    neighborhood_id: string
    neighborhood_name: string
    neighborhood_name_ar: string
    avg_price_per_sqm: number
    transaction_count: number
  }[]
> {
  try {
    const supabase = await createClient()

    // جلب مدينة الحي المرجعي (Reference data — not org-scoped)
    const { data: refNeighborhood, error: refError } = await supabase
      .from('neighborhoods')
      .select('city_id')
      .eq('id', neighborhoodId)
      .single()

    if (refError) throw refError

    // جلب احياء نفس المدينة (Reference data)
    const { data: neighbors, error: nbError } = await supabase
      .from('neighborhoods')
      .select('id, name, name_ar')
      .eq('city_id', refNeighborhood.city_id)
      .neq('id', neighborhoodId)

    if (nbError) throw nbError

    const results: {
      neighborhood_id: string
      neighborhood_name: string
      neighborhood_name_ar: string
      avg_price_per_sqm: number
      transaction_count: number
    }[] = []

    for (const nb of neighbors ?? []) {
      const { data: txData } = await supabase
        .from('market_transactions')
        .select('price_per_sqm')
        .eq('neighborhood_id', nb.id)
        .eq('organization_id', organizationId)
        .order('transaction_date', { ascending: false })
        .limit(30)

      const prices = (txData ?? [])
        .map((t) => t.price_per_sqm)
        .filter((p): p is number => p != null && p > 0)

      if (prices.length > 0) {
        results.push({
          neighborhood_id: nb.id,
          neighborhood_name: nb.name,
          neighborhood_name_ar: nb.name_ar,
          avg_price_per_sqm: Math.round(
            prices.reduce((a, b) => a + b, 0) / prices.length
          ),
          transaction_count: prices.length,
        })
      }
    }

    return results.sort((a, b) => b.avg_price_per_sqm - a.avg_price_per_sqm)
  } catch (err) {
    console.error('[pricing.service] getComparablePricing failed:', err)
    throw new Error(
      `فشل جلب التسعير المقارن (حي=${neighborhoodId}, منظمة=${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// نطاق الاسعار — Price Range
// ============================================================================

/**
 * الحصول على نطاق الاسعار (الحد الادنى والاقصى والمتوسط) لحي ونوع عقار
 * ضمن نطاق المنظمة
 */
export async function getPriceRange(
  neighborhoodId: string,
  organizationId: string,
  propertyTypeId?: string
): Promise<{
  min_price_per_sqm: number
  max_price_per_sqm: number
  avg_price_per_sqm: number
  median_price_per_sqm: number
  percentile_25: number
  percentile_75: number
  sample_size: number
}> {
  try {
    const supabase = await createClient()

    let query = supabase
      .from('market_transactions')
      .select('price_per_sqm')
      .eq('neighborhood_id', neighborhoodId)
      .eq('organization_id', organizationId)
      .order('transaction_date', { ascending: false })
      .limit(100)

    if (propertyTypeId) {
      query = query.eq('property_type_id', propertyTypeId)
    }

    const { data, error } = await query
    if (error) throw error

    const prices = (data ?? [])
      .map((t) => t.price_per_sqm)
      .filter((p): p is number => p != null && p > 0)
      .sort((a, b) => a - b)

    if (prices.length === 0) {
      return {
        min_price_per_sqm: 0,
        max_price_per_sqm: 0,
        avg_price_per_sqm: 0,
        median_price_per_sqm: 0,
        percentile_25: 0,
        percentile_75: 0,
        sample_size: 0,
      }
    }

    const avg = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
    const median =
      prices.length % 2 === 0
        ? Math.round((prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2)
        : prices[Math.floor(prices.length / 2)]
    const p25Index = Math.floor(prices.length * 0.25)
    const p75Index = Math.floor(prices.length * 0.75)

    return {
      min_price_per_sqm: prices[0],
      max_price_per_sqm: prices[prices.length - 1],
      avg_price_per_sqm: avg,
      median_price_per_sqm: median,
      percentile_25: prices[p25Index],
      percentile_75: prices[p75Index],
      sample_size: prices.length,
    }
  } catch (err) {
    console.error('[pricing.service] getPriceRange failed:', err)
    throw new Error(
      `فشل جلب نطاق الاسعار (حي=${neighborhoodId}, منظمة=${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}
