/**
 * Basira AI - Memos Service
 * خدمة مذكرات الاستثمار — ادارة المذكرات الاستثمارية
 */

import { createClient } from '@/lib/supabase/server'
import type { InvestmentMemo, MemoStatus, MemoType, Neighborhood } from '@/types/database'
import type { Pagination, PaginatedResponse, FilterParams } from '@/types/common'
import type { CreateMemoInput } from '@/types/reports'

// ============================================================================
// Enriched types
// ============================================================================

/** مذكرة استثمارية مع بيانات الحي المرتبطة */
export type InvestmentMemoWithNeighborhood = InvestmentMemo & {
  neighborhood: Pick<Neighborhood, 'id' | 'name' | 'name_ar' | 'slug'> | null
}

const MEMO_WITH_NEIGHBORHOOD_SELECT = `
  *,
  neighborhood:neighborhoods (
    id,
    name,
    name_ar,
    slug
  )
` as const

/**
 * Shape of the row returned by a nested select against `investment_memos`
 * with the neighborhood relation. Supabase's inferred generic picks a looser
 * shape for the nested key (single or array), so we declare the expected
 * intersection once and reuse via a mapper below.
 */
type MemoJoinedRow = InvestmentMemo & {
  neighborhood:
    | Pick<Neighborhood, 'id' | 'name' | 'name_ar' | 'slug'>
    | Pick<Neighborhood, 'id' | 'name' | 'name_ar' | 'slug'>[]
    | null
}

function mapMemoRow(row: MemoJoinedRow): InvestmentMemoWithNeighborhood {
  const { neighborhood, ...rest } = row
  const n = Array.isArray(neighborhood) ? neighborhood[0] ?? null : neighborhood
  return { ...(rest as InvestmentMemo), neighborhood: n ?? null }
}

// ============================================================================
// قائمة المذكرات — Memo Listings
// ============================================================================

/**
 * الحصول على قائمة المذكرات لمنظمة مع فلاتر وتقسيم صفحات
 */
export async function getMemos(
  organizationId: string,
  filters?: FilterParams,
  pagination?: Pagination
): Promise<PaginatedResponse<InvestmentMemoWithNeighborhood>> {
  try {
    const supabase = await createClient()
    const page = pagination?.page ?? 1
    const perPage = pagination?.per_page ?? 20
    const from = (page - 1) * perPage
    const to = from + perPage - 1

    let query = supabase
      .from('investment_memos')
      .select(MEMO_WITH_NEIGHBORHOOD_SELECT, { count: 'exact' })
      .eq('organization_id', organizationId)
      .order('updated_at', { ascending: false })

    // تطبيق الفلاتر
    if (filters?.status) {
      query = query.eq('status', filters.status as MemoStatus)
    }
    if (filters?.type) {
      query = query.eq('type', filters.type as MemoType)
    }
    if (filters?.neighborhood_id) {
      query = query.eq('neighborhood_id', filters.neighborhood_id)
    }
    if (filters?.search) {
      query = query.or(
        `title.ilike.%${filters.search}%,content.ilike.%${filters.search}%`
      )
    }

    query = query.range(from, to)

    const { data, error, count } = await query

    if (error) throw error

    const rows = (data ?? []) as MemoJoinedRow[]
    const total = count ?? 0
    const totalPages = Math.ceil(total / perPage)

    return {
      data: rows.map(mapMemoRow),
      total,
      page,
      per_page: perPage,
      total_pages: totalPages,
      has_next: page < totalPages,
      has_prev: page > 1,
    }
  } catch (err) {
    console.error('[memos.service] getMemos failed:', err)
    throw new Error(
      `فشل جلب قائمة المذكرات للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// تفاصيل المذكرة — Memo Details
// ============================================================================

/**
 * الحصول على مذكرة واحدة بالمعرف ضمن نطاق المنظمة
 */
export async function getMemoById(
  id: string,
  organizationId: string
): Promise<InvestmentMemoWithNeighborhood> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('investment_memos')
      .select(MEMO_WITH_NEIGHBORHOOD_SELECT)
      .eq('id', id)
      .eq('organization_id', organizationId)
      .single()

    if (error) throw error
    return mapMemoRow(data as MemoJoinedRow)
  } catch (err) {
    console.error('[memos.service] getMemoById failed:', err)
    throw new Error(
      `فشل جلب المذكرة (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// ادارة المذكرات — Memo Management
// ============================================================================

/**
 * انشاء مذكرة استثمارية جديدة
 */
export async function createMemo(
  organizationId: string,
  createdBy: string,
  input: CreateMemoInput
): Promise<InvestmentMemo> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('investment_memos')
      .insert({
        organization_id: organizationId,
        created_by: createdBy,
        title: input.title,
        content: input.content,
        type: input.type,
        status: 'draft' as MemoStatus,
        neighborhood_id: input.neighborhood_id ?? null,
        property_type_id: input.property_type_id ?? null,
        financial_data: input.financial_data ?? null,
      })
      .select()
      .single()

    if (error) throw error
    return data
  } catch (err) {
    console.error('[memos.service] createMemo failed:', err)
    throw new Error(
      `فشل انشاء مذكرة للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * تحديث مذكرة استثمارية
 */
export async function updateMemo(
  id: string,
  organizationId: string,
  data: Partial<{
    title: string
    content: string
    type: MemoType
    status: MemoStatus
    neighborhood_id: string | null
    property_type_id: string | null
    financial_data: Record<string, unknown> | null
    metadata: Record<string, unknown> | null
  }>
): Promise<InvestmentMemo> {
  try {
    const supabase = await createClient()

    const { data: memo, error } = await supabase
      .from('investment_memos')
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('organization_id', organizationId)
      .select()
      .single()

    if (error) throw error
    return memo
  } catch (err) {
    console.error('[memos.service] updateMemo failed:', err)
    throw new Error(
      `فشل تحديث المذكرة (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * حذف مذكرة استثمارية ضمن نطاق المنظمة
 */
export async function deleteMemo(
  id: string,
  organizationId: string
): Promise<void> {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('investment_memos')
      .delete()
      .eq('id', id)
      .eq('organization_id', organizationId)

    if (error) throw error
  } catch (err) {
    console.error('[memos.service] deleteMemo failed:', err)
    throw new Error(
      `فشل حذف المذكرة (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}
