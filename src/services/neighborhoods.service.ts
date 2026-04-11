/**
 * Basira AI - Neighborhoods Service
 * خدمة الاحياء — استعلامات البحث والتفاصيل والمقارنة
 */

import { createClient } from '@/lib/supabase/server'
import type {
  Neighborhood,
  NeighborhoodWithRelations,
  NeighborhoodWithScores,
  NeighborhoodDnaProfile,
  District,
  City,
  AreaScore,
  AreaMarketPhase,
} from '@/types/database'
import type {
  Pagination,
  PaginatedResponse,
  FilterParams,
  SortConfig,
} from '@/types/common'

// ============================================================================
// انواع مساعدة داخلية — Internal Query Row Types
// ============================================================================

/**
 * شكل الصف الراجع من استعلام supabase للحي مع العلاقات والدرجات.
 * supabase يعيد العلاقات كمصفوفات، ونحن نختار احدث عنصر قبل تكوين
 * النوع العام NeighborhoodWithScores.
 */
type NeighborhoodJoinedRow = Neighborhood & {
  district: District | null
  city: City | null
  area_score: AreaScore[] | null
  market_phase: AreaMarketPhase[] | null
}

/**
 * تحويل صف الاستعلام الى نوع NeighborhoodWithScores بامان
 * (بدون double-cast عبر unknown)
 */
function toNeighborhoodWithScores(
  row: NeighborhoodJoinedRow
): NeighborhoodWithScores {
  const { area_score, market_phase, district, city, ...rest } = row
  return {
    ...(rest as Neighborhood),
    district: (district ?? {}) as District,
    city: (city ?? {}) as City,
    area_score: Array.isArray(area_score) && area_score.length > 0 ? area_score[0] : null,
    market_phase:
      Array.isArray(market_phase) && market_phase.length > 0 ? market_phase[0] : null,
  }
}

// ============================================================================
// قائمة الاحياء — Neighborhood Listings
// ============================================================================

/**
 * الحصول على قائمة الاحياء مع فلاتر وترتيب وتقسيم صفحات
 *
 * ملاحظة: جدول neighborhoods نفسه بيانات مرجعية مشتركة، لكن الـ JOINs
 * (area_scores, area_market_phases) خاصة بالمنظمة ويجب فلترتها.
 */
export async function getNeighborhoods(
  organizationId: string,
  filters?: FilterParams,
  pagination?: Pagination,
  sort?: SortConfig
): Promise<PaginatedResponse<NeighborhoodWithScores>> {
  try {
    const supabase = await createClient()
    const page = pagination?.page ?? 1
    const perPage = pagination?.per_page ?? 20
    const from = (page - 1) * perPage
    const to = from + perPage - 1

    // الفلترة على جدول area_scores و area_market_phases بالمنظمة عبر inner join
    let query = supabase
      .from('neighborhoods')
      .select(
        `
      *,
      district:districts (*),
      city:cities (*),
      area_score:area_scores!inner (*),
      market_phase:area_market_phases!inner (*)
    `,
        { count: 'exact' }
      )
      .eq('area_scores.organization_id', organizationId)
      .eq('area_market_phases.organization_id', organizationId)

    // تطبيق الفلاتر
    if (filters?.city_id) {
      query = query.eq('city_id', filters.city_id)
    }
    if (filters?.district_id) {
      query = query.eq('district_id', filters.district_id)
    }
    if (filters?.search) {
      query = query.or(
        `name.ilike.%${filters.search}%,name_ar.ilike.%${filters.search}%`
      )
    }

    // الترتيب
    const sortField = sort?.field ?? 'name_ar'
    const sortDirection =
      sort?.direction === 'desc' ? { ascending: false } : { ascending: true }
    query = query.order(sortField, sortDirection)

    // التصفح
    query = query.range(from, to)

    const { data, error, count } = await query

    if (error) throw error

    const rows = (data ?? []) as NeighborhoodJoinedRow[]
    const mapped = rows.map(toNeighborhoodWithScores)

    const total = count ?? 0
    const totalPages = Math.ceil(total / perPage)

    return {
      data: mapped,
      total,
      page,
      per_page: perPage,
      total_pages: totalPages,
      has_next: page < totalPages,
      has_prev: page > 1,
    }
  } catch (err) {
    console.error('[neighborhoods.service] getNeighborhoods failed:', err)
    throw new Error(
      `فشل جلب قائمة الاحياء للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// تفاصيل الحي — Neighborhood Details
// ============================================================================

/**
 * الحصول على تفاصيل حي واحد بالمعرف مع الدرجات والمرحلة وبصمة DNA
 *
 * الـ JOINs area_scores/area_market_phases/neighborhood_dna_profiles خاصة
 * بالمنظمة وتتم فلترتها بـ organizationId.
 */
export async function getNeighborhoodById(
  id: string,
  organizationId: string
): Promise<
  NeighborhoodWithScores & {
    dna_profile: NeighborhoodDnaProfile | null
  }
> {
  try {
    const supabase = await createClient()

    // 1. جلب بيانات الحي المرجعية
    const { data: neighborhood, error: nbError } = await supabase
      .from('neighborhoods')
      .select(
        `
      *,
      district:districts (*),
      city:cities (*)
    `
      )
      .eq('id', id)
      .single()

    if (nbError) throw nbError

    // 2. جلب الدرجات (احدث درجة) مفلترة بالمنظمة
    const { data: scoreRow } = await supabase
      .from('area_scores')
      .select('*')
      .eq('neighborhood_id', id)
      .eq('organization_id', organizationId)
      .order('calculated_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    // 3. جلب مرحلة السوق مفلترة بالمنظمة
    const { data: phaseRow } = await supabase
      .from('area_market_phases')
      .select('*')
      .eq('neighborhood_id', id)
      .eq('organization_id', organizationId)
      .maybeSingle()

    // 4. جلب بصمة DNA مفلترة بالمنظمة
    const { data: dnaRow } = await supabase
      .from('neighborhood_dna_profiles')
      .select('*')
      .eq('neighborhood_id', id)
      .eq('organization_id', organizationId)
      .maybeSingle()

    const base = neighborhood as Neighborhood & {
      district: District | null
      city: City | null
    }

    return {
      ...(base as Neighborhood),
      district: (base.district ?? {}) as District,
      city: (base.city ?? {}) as City,
      area_score: (scoreRow as AreaScore | null) ?? null,
      market_phase: (phaseRow as AreaMarketPhase | null) ?? null,
      dna_profile: (dnaRow as NeighborhoodDnaProfile | null) ?? null,
    }
  } catch (err) {
    console.error('[neighborhoods.service] getNeighborhoodById failed:', err)
    throw new Error(
      `فشل جلب الحي (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * الحصول على احياء مدينة معينة
 *
 * Reference data — not org-scoped. يعيد فقط بيانات الحي/المدينة/المنطقة
 * بدون اي JOINs خاصة بالمنظمة.
 */
export async function getNeighborhoodsByCity(
  cityId: string
): Promise<NeighborhoodWithRelations[]> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('neighborhoods')
      .select(
        `
      *,
      district:districts (*),
      city:cities (*)
    `
      )
      .eq('city_id', cityId)
      .order('name_ar')

    if (error) throw error

    const rows = (data ?? []) as (Neighborhood & {
      district: District | null
      city: City | null
    })[]

    return rows.map((r) => ({
      ...(r as Neighborhood),
      district: (r.district ?? {}) as District,
      city: (r.city ?? {}) as City,
    }))
  } catch (err) {
    console.error('[neighborhoods.service] getNeighborhoodsByCity failed:', err)
    throw new Error(
      `فشل جلب احياء المدينة (${cityId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// البحث — Search
// ============================================================================

/**
 * البحث عن احياء بنص حر (اسم عربي او انجليزي)
 *
 * Reference data — not org-scoped.
 */
export async function searchNeighborhoods(
  query: string,
  limit: number = 10
): Promise<NeighborhoodWithRelations[]> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('neighborhoods')
      .select(
        `
      *,
      district:districts (*),
      city:cities (*)
    `
      )
      .or(`name.ilike.%${query}%,name_ar.ilike.%${query}%`)
      .limit(limit)

    if (error) throw error

    const rows = (data ?? []) as (Neighborhood & {
      district: District | null
      city: City | null
    })[]

    return rows.map((r) => ({
      ...(r as Neighborhood),
      district: (r.district ?? {}) as District,
      city: (r.city ?? {}) as City,
    }))
  } catch (err) {
    console.error('[neighborhoods.service] searchNeighborhoods failed:', err)
    throw new Error(
      `فشل البحث في الاحياء: ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// الاحياء المشابهة — Comparable Neighborhoods
// ============================================================================

/**
 * الحصول على احياء مشابهة بناء على الدرجات والمرحلة
 *
 * الدرجات والمراحل خاصة بالمنظمة — تتم فلترتها بـ organizationId.
 */
export async function getComparableNeighborhoods(
  neighborhoodId: string,
  organizationId: string,
  limit: number = 5
): Promise<NeighborhoodWithScores[]> {
  try {
    const supabase = await createClient()

    // جلب درجات الحي المرجعي (خاصة بالمنظمة)
    const { data: refScore, error: refError } = await supabase
      .from('area_scores')
      .select('overall_score, neighborhood_id')
      .eq('neighborhood_id', neighborhoodId)
      .eq('organization_id', organizationId)
      .order('calculated_at', { ascending: false })
      .limit(1)
      .single()

    if (refError || !refScore) {
      // في حالة عدم وجود درجات، نعيد الاحياء في نفس المدينة
      const { data: refNeighborhood } = await supabase
        .from('neighborhoods')
        .select('city_id')
        .eq('id', neighborhoodId)
        .single()

      if (!refNeighborhood) return []

      const { data, error } = await supabase
        .from('neighborhoods')
        .select(
          `
        *,
        district:districts (*),
        city:cities (*),
        area_score:area_scores!inner (*),
        market_phase:area_market_phases!inner (*)
      `
        )
        .eq('area_scores.organization_id', organizationId)
        .eq('area_market_phases.organization_id', organizationId)
        .eq('city_id', refNeighborhood.city_id)
        .neq('id', neighborhoodId)
        .limit(limit)

      if (error) throw error
      return (data as NeighborhoodJoinedRow[] | null ?? []).map(
        toNeighborhoodWithScores
      )
    }

    // البحث عن احياء بدرجات قريبة (+-15 نقطة) ضمن نفس المنظمة
    const scoreMin = Math.max(0, refScore.overall_score - 15)
    const scoreMax = Math.min(100, refScore.overall_score + 15)

    const { data: similarScores, error: scoresError } = await supabase
      .from('area_scores')
      .select('neighborhood_id')
      .eq('organization_id', organizationId)
      .gte('overall_score', scoreMin)
      .lte('overall_score', scoreMax)
      .neq('neighborhood_id', neighborhoodId)
      .limit(limit)

    if (scoresError) throw scoresError

    const neighborhoodIds = (similarScores ?? []).map((s) => s.neighborhood_id)
    if (neighborhoodIds.length === 0) return []

    const { data, error } = await supabase
      .from('neighborhoods')
      .select(
        `
      *,
      district:districts (*),
      city:cities (*),
      area_score:area_scores!inner (*),
      market_phase:area_market_phases!inner (*)
    `
      )
      .eq('area_scores.organization_id', organizationId)
      .eq('area_market_phases.organization_id', organizationId)
      .in('id', neighborhoodIds)

    if (error) throw error
    return (data as NeighborhoodJoinedRow[] | null ?? []).map(
      toNeighborhoodWithScores
    )
  } catch (err) {
    console.error(
      '[neighborhoods.service] getComparableNeighborhoods failed:',
      err
    )
    throw new Error(
      `فشل جلب الاحياء المشابهة (${neighborhoodId}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}
