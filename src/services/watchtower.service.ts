/**
 * Basira AI - Watchtower Service
 * خدمة برج المراقبة — التنبيهات والاحداث والملخص
 */

import { createClient } from '@/lib/supabase/server'
import type {
  Alert,
  AlertEvent,
  AlertWithEvents,
  AlertType,
  AlertStatus,
} from '@/types/database'
import type { FilterParams } from '@/types/common'

// ============================================================================
// التنبيهات — Alerts
// ============================================================================

/**
 * الحصول على قائمة التنبيهات لمنظمة مع فلاتر
 */
export async function getAlerts(
  organizationId: string,
  filters?: FilterParams
): Promise<AlertWithEvents[]> {
  try {
    const supabase = await createClient()

    let query = supabase
      .from('alerts')
      .select(`
        *,
        events:alert_events (*)
      `)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })

    if (filters?.status) {
      query = query.eq('status', filters.status as AlertStatus)
    }
    if (filters?.neighborhood_id) {
      query = query.eq('neighborhood_id', filters.neighborhood_id)
    }
    if (filters?.type) {
      query = query.eq('type', filters.type as AlertType)
    }

    const { data, error } = await query

    if (error) throw error

    // حساب عدد الاحداث غير المقروءة
    return (data ?? []).map((alert) => {
      const events = (alert.events ?? []) as AlertEvent[]
      return {
        ...alert,
        events,
        unread_count: events.filter((e) => !e.is_read).length,
      }
    }) as AlertWithEvents[]
  } catch (err) {
    console.error('[watchtower.service] getAlerts failed:', err)
    throw new Error(
      `فشل جلب التنبيهات للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * الحصول على احداث التنبيهات لمنظمة
 */
export async function getAlertEvents(
  organizationId: string,
  filters?: FilterParams
): Promise<(AlertEvent & { alert: Alert })[]> {
  try {
    const supabase = await createClient()

    let query = supabase
      .from('alert_events')
      .select(`
        *,
        alert:alerts!inner (*)
      `)
      .eq('alert.organization_id', organizationId)
      .order('triggered_at', { ascending: false })

    if (filters?.status === 'unread') {
      query = query.eq('is_read', false)
    }

    const { data, error } = await query

    if (error) throw error
    return (data ?? []) as (AlertEvent & { alert: Alert })[]
  } catch (err) {
    console.error('[watchtower.service] getAlertEvents failed:', err)
    throw new Error(
      `فشل جلب احداث التنبيهات للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// ادارة التنبيهات — Alert Management
// ============================================================================

/**
 * انشاء تنبيه جديد
 */
export async function createAlert(data: {
  organization_id: string
  created_by: string
  name: string
  type: AlertType
  conditions: Record<string, unknown>
  neighborhood_id?: string
}): Promise<Alert> {
  try {
    const supabase = await createClient()

    const { data: alert, error } = await supabase
      .from('alerts')
      .insert({
        organization_id: data.organization_id,
        created_by: data.created_by,
        name: data.name,
        type: data.type,
        conditions: data.conditions,
        neighborhood_id: data.neighborhood_id ?? null,
        status: 'active' as AlertStatus,
      })
      .select()
      .single()

    if (error) throw error
    return alert
  } catch (err) {
    console.error('[watchtower.service] createAlert failed:', err)
    throw new Error(
      `فشل انشاء التنبيه: ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * تحديث تنبيه
 */
export async function updateAlert(
  id: string,
  data: Partial<{
    name: string
    type: AlertType
    conditions: Record<string, unknown>
    neighborhood_id: string | null
    status: AlertStatus
  }>
): Promise<Alert> {
  try {
    const supabase = await createClient()

    const { data: alert, error } = await supabase
      .from('alerts')
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return alert
  } catch (err) {
    console.error('[watchtower.service] updateAlert failed:', err)
    throw new Error(
      `فشل تحديث التنبيه (${id}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * حذف تنبيه
 */
export async function deleteAlert(id: string): Promise<void> {
  try {
    const supabase = await createClient()

    // حذف الاحداث المرتبطة اولا
    const { error: eventsError } = await supabase
      .from('alert_events')
      .delete()
      .eq('alert_id', id)

    if (eventsError) throw eventsError

    const { error } = await supabase
      .from('alerts')
      .delete()
      .eq('id', id)

    if (error) throw error
  } catch (err) {
    console.error('[watchtower.service] deleteAlert failed:', err)
    throw new Error(
      `فشل حذف التنبيه (${id}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// احداث التنبيهات — Alert Events
// ============================================================================

/**
 * تعليم حدث كمقروء
 */
export async function markEventRead(eventId: string): Promise<void> {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('alert_events')
      .update({ is_read: true })
      .eq('id', eventId)

    if (error) throw error
  } catch (err) {
    console.error('[watchtower.service] markEventRead failed:', err)
    throw new Error(
      `فشل تعليم الحدث كمقروء (${eventId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * تعليم جميع احداث تنبيه كمقروءة
 */
export async function markAllEventsRead(alertId: string): Promise<void> {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('alert_events')
      .update({ is_read: true })
      .eq('alert_id', alertId)
      .eq('is_read', false)

    if (error) throw error
  } catch (err) {
    console.error('[watchtower.service] markAllEventsRead failed:', err)
    throw new Error(
      `فشل تعليم احداث التنبيه (${alertId}) كمقروءة: ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// ملخص برج المراقبة — Watchtower Summary
// ============================================================================

/**
 * الحصول على ملخص برج المراقبة لمنظمة
 */
export async function getWatchtowerSummary(organizationId: string): Promise<{
  total_alerts: number
  active_alerts: number
  total_events: number
  unread_events: number
  recent_events: (AlertEvent & { alert: Pick<Alert, 'name' | 'type'> })[]
  alerts_by_type: Record<string, number>
}> {
  try {
    const supabase = await createClient()

    // عدد التنبيهات
    const { count: totalAlerts } = await supabase
      .from('alerts')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', organizationId)

    const { count: activeAlerts } = await supabase
      .from('alerts')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .eq('status', 'active')

    // التنبيهات حسب النوع
    const { data: alertsByType } = await supabase
      .from('alerts')
      .select('type')
      .eq('organization_id', organizationId)

    const typeCounts: Record<string, number> = {}
    for (const alert of alertsByType ?? []) {
      typeCounts[alert.type] = (typeCounts[alert.type] ?? 0) + 1
    }

    // عدد الاحداث
    const { data: allEvents } = await supabase
      .from('alert_events')
      .select(`
        *,
        alert:alerts!inner (name, type, organization_id)
      `)
      .eq('alert.organization_id', organizationId)
      .order('triggered_at', { ascending: false })

    const events = (allEvents ?? []) as (AlertEvent & {
      alert: Pick<Alert, 'name' | 'type'> & { organization_id: string }
    })[]

    const totalEvents = events.length
    const unreadEvents = events.filter((e) => !e.is_read).length
    const recentEvents = events.slice(0, 10).map(({ alert, ...event }) => ({
      ...event,
      alert: { name: alert.name, type: alert.type },
    }))

    return {
      total_alerts: totalAlerts ?? 0,
      active_alerts: activeAlerts ?? 0,
      total_events: totalEvents,
      unread_events: unreadEvents,
      recent_events: recentEvents,
      alerts_by_type: typeCounts,
    }
  } catch (err) {
    console.error('[watchtower.service] getWatchtowerSummary failed:', err)
    throw new Error(
      `فشل جلب ملخص برج المراقبة للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}
