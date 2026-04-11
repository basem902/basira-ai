/**
 * Basira AI - Watchlists Service
 * خدمة قوائم المتابعة — ادارة القوائم وعناصرها
 */

import { createClient } from '@/lib/supabase/server'
import type {
  Watchlist,
  WatchlistItem,
  WatchlistWithItems,
  Neighborhood,
} from '@/types/database'

// ============================================================================
// Internal Query Row Types
// ============================================================================

/**
 * Shape of a single watchlist row joined with its items and the nested
 * neighborhood relation. Typed explicitly so the mapper below can safely
 * normalize it into the public `WatchlistWithItems` type without a
 * double-cast.
 */
type WatchlistItemWithNeighborhoodRow = WatchlistItem & {
  neighborhood: Neighborhood | Neighborhood[] | null
}

type WatchlistWithItemsRow = Watchlist & {
  items: WatchlistItemWithNeighborhoodRow[] | null
}

function mapWatchlistRow(row: WatchlistWithItemsRow): WatchlistWithItems {
  const items = (row.items ?? []).map((it) => {
    const n = Array.isArray(it.neighborhood) ? it.neighborhood[0] : it.neighborhood
    return {
      ...(it as WatchlistItem),
      neighborhood: (n ?? {}) as Neighborhood,
    }
  })
  const { items: _omitted, ...rest } = row
  void _omitted
  return {
    ...(rest as Watchlist),
    items,
  }
}

// ============================================================================
// قوائم المتابعة — Watchlists
// ============================================================================

/**
 * الحصول على جميع قوائم المتابعة لمنظمة
 */
export async function getWatchlists(
  organizationId: string
): Promise<(Watchlist & { item_count: number })[]> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('watchlists')
      .select(
        `
      *,
      items:watchlist_items (id)
    `
      )
      .eq('organization_id', organizationId)
      .order('updated_at', { ascending: false })

    if (error) throw error

    return (data ?? []).map((wl) => ({
      ...wl,
      item_count: (wl.items as { id: string }[])?.length ?? 0,
      items: undefined,
    })) as (Watchlist & { item_count: number })[]
  } catch (err) {
    console.error('[watchlists.service] getWatchlists failed:', err)
    throw new Error(
      `فشل جلب قوائم المتابعة للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * الحصول على قائمة متابعة واحدة بالمعرف مع العناصر والاحياء
 * مفلتر بالمنظمة لمنع الوصول عبر المنظمات.
 */
export async function getWatchlistById(
  id: string,
  organizationId: string
): Promise<WatchlistWithItems> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('watchlists')
      .select(
        `
      *,
      items:watchlist_items (
        *,
        neighborhood:neighborhoods (
          id,
          name,
          name_ar,
          slug,
          city_id,
          district_id
        )
      )
    `
      )
      .eq('id', id)
      .eq('organization_id', organizationId)
      .single()

    if (error) throw error
    return mapWatchlistRow(data as WatchlistWithItemsRow)
  } catch (err) {
    console.error('[watchlists.service] getWatchlistById failed:', err)
    throw new Error(
      `فشل جلب قائمة المتابعة (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// ادارة القوائم — Watchlist Management
// ============================================================================

/**
 * انشاء قائمة متابعة جديدة
 */
export async function createWatchlist(data: {
  organization_id: string
  created_by: string
  name: string
  description?: string
}): Promise<Watchlist> {
  try {
    const supabase = await createClient()

    const { data: watchlist, error } = await supabase
      .from('watchlists')
      .insert({
        organization_id: data.organization_id,
        created_by: data.created_by,
        name: data.name,
        description: data.description ?? null,
      })
      .select()
      .single()

    if (error) throw error
    return watchlist
  } catch (err) {
    console.error('[watchlists.service] createWatchlist failed:', err)
    throw new Error(
      `فشل انشاء قائمة متابعة للمنظمة (${data.organization_id}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * تحديث قائمة متابعة
 */
export async function updateWatchlist(
  id: string,
  organizationId: string,
  data: Partial<{
    name: string
    description: string | null
  }>
): Promise<Watchlist> {
  try {
    const supabase = await createClient()

    const { data: watchlist, error } = await supabase
      .from('watchlists')
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('organization_id', organizationId)
      .select()
      .single()

    if (error) throw error
    return watchlist
  } catch (err) {
    console.error('[watchlists.service] updateWatchlist failed:', err)
    throw new Error(
      `فشل تحديث قائمة المتابعة (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * حذف قائمة متابعة مع عناصرها ضمن نطاق المنظمة
 */
export async function deleteWatchlist(
  id: string,
  organizationId: string
): Promise<void> {
  try {
    const supabase = await createClient()

    // التحقق من الملكية قبل الحذف
    const { data: owned, error: checkError } = await supabase
      .from('watchlists')
      .select('id')
      .eq('id', id)
      .eq('organization_id', organizationId)
      .single()

    if (checkError || !owned) {
      throw new Error('قائمة المتابعة غير موجودة او لا تخص هذه المنظمة')
    }

    // حذف العناصر اولا
    const { error: itemsError } = await supabase
      .from('watchlist_items')
      .delete()
      .eq('watchlist_id', id)

    if (itemsError) throw itemsError

    const { error } = await supabase
      .from('watchlists')
      .delete()
      .eq('id', id)
      .eq('organization_id', organizationId)

    if (error) throw error
  } catch (err) {
    console.error('[watchlists.service] deleteWatchlist failed:', err)
    throw new Error(
      `فشل حذف قائمة المتابعة (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// عناصر القائمة — Watchlist Items
// ============================================================================

/**
 * اضافة حي الى قائمة متابعة (متحقق من ان القائمة تخص المنظمة)
 */
export async function addItem(
  watchlistId: string,
  organizationId: string,
  neighborhoodId: string,
  notes?: string
): Promise<WatchlistItem> {
  try {
    const supabase = await createClient()

    // التحقق من ان القائمة تخص المنظمة
    const { data: parent, error: parentError } = await supabase
      .from('watchlists')
      .select('id')
      .eq('id', watchlistId)
      .eq('organization_id', organizationId)
      .single()

    if (parentError || !parent) {
      throw new Error('قائمة المتابعة غير موجودة او لا تخص هذه المنظمة')
    }

    // التحقق من عدم وجود العنصر مسبقا — قد لا يوجد، نستخدم maybeSingle
    const { data: existing } = await supabase
      .from('watchlist_items')
      .select('id')
      .eq('watchlist_id', watchlistId)
      .eq('neighborhood_id', neighborhoodId)
      .maybeSingle()

    if (existing) {
      throw new Error('هذا الحي موجود بالفعل في قائمة المتابعة')
    }

    const { data: item, error } = await supabase
      .from('watchlist_items')
      .insert({
        watchlist_id: watchlistId,
        neighborhood_id: neighborhoodId,
        note: notes ?? null,
      })
      .select()
      .single()

    if (error) throw error

    // تحديث تاريخ تعديل القائمة
    await supabase
      .from('watchlists')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', watchlistId)
      .eq('organization_id', organizationId)

    return item
  } catch (err) {
    console.error('[watchlists.service] addItem failed:', err)
    throw new Error(
      `فشل اضافة حي لقائمة المتابعة (${watchlistId}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * حذف عنصر من قائمة متابعة (متحقق من ان القائمة الحاوية تخص المنظمة)
 */
export async function removeItem(
  itemId: string,
  organizationId: string
): Promise<void> {
  try {
    const supabase = await createClient()

    // جلب معرف القائمة والتحقق من ملكية المنظمة عبر JOIN
    const { data: item, error: itemError } = await supabase
      .from('watchlist_items')
      .select('watchlist_id, watchlist:watchlists!inner(id, organization_id)')
      .eq('id', itemId)
      .eq('watchlist.organization_id', organizationId)
      .single()

    if (itemError || !item) {
      throw new Error('العنصر غير موجود او لا يخص هذه المنظمة')
    }

    const { error } = await supabase
      .from('watchlist_items')
      .delete()
      .eq('id', itemId)

    if (error) throw error

    // تحديث تاريخ تعديل القائمة
    await supabase
      .from('watchlists')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', item.watchlist_id)
      .eq('organization_id', organizationId)
  } catch (err) {
    console.error('[watchlists.service] removeItem failed:', err)
    throw new Error(
      `فشل حذف عنصر قائمة المتابعة (${itemId}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}
