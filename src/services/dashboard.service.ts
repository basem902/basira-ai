/**
 * Basira AI - Dashboard Service
 * خدمة لوحة القيادة — مؤشرات KPI المُجمَّعة
 */

import { createClient } from '@/lib/supabase/server'

// ============================================================================
// الانواع — Types
// ============================================================================

export interface DashboardKPIs {
  total_neighborhoods: number
  avg_score: number | null
  opportunities_count: number
  risks_count: number
  active_alerts: number
  total_transactions: number
  avg_price_per_sqm: number | null
  last_updated: string | null
}

// الشكل الخام الراجع من RPC — قد تاتي الحقول الرقمية كسلاسل نصية (numeric)
interface DashboardKPIsRow {
  total_neighborhoods: number | string | null
  avg_score: number | string | null
  opportunities_count: number | string | null
  risks_count: number | string | null
  active_alerts: number | string | null
  total_transactions: number | string | null
  avg_price_per_sqm: number | string | null
  last_updated: string | null
}

// ============================================================================
// المساعدات — Helpers
// ============================================================================

function toInt(value: number | string | null | undefined): number {
  if (value === null || value === undefined) return 0
  const n = typeof value === 'string' ? Number.parseFloat(value) : value
  return Number.isFinite(n) ? Math.trunc(n) : 0
}

function toNumOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null
  const n = typeof value === 'string' ? Number.parseFloat(value) : value
  return Number.isFinite(n) ? n : null
}

function emptyKPIs(): DashboardKPIs {
  return {
    total_neighborhoods: 0,
    avg_score: null,
    opportunities_count: 0,
    risks_count: 0,
    active_alerts: 0,
    total_transactions: 0,
    avg_price_per_sqm: null,
    last_updated: null,
  }
}

// ============================================================================
// الدوال العامة — Public API
// ============================================================================

/**
 * استدعاء دالة get_dashboard_kpis في قاعدة البيانات عبر RPC
 * وارجاع الكائن المتوافق مع الواجهة DashboardKPIs.
 *
 * ترمي خطأ عند فشل الاستعلام حتى يتعامل Promise.allSettled في الصفحة
 * مع الفشل الجزئي بدون اسقاط بقية المكونات.
 */
export async function getDashboardKPIs(
  organizationId: string
): Promise<DashboardKPIs> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase.rpc('get_dashboard_kpis', {
      p_org_id: organizationId,
    })

    if (error) {
      console.error('[dashboard.service] rpc error:', error)
      throw new Error(error.message)
    }

    // RPC ترجع صفوف؛ نتوقع صف واحد فقط
    const row: DashboardKPIsRow | null = Array.isArray(data)
      ? (data[0] as DashboardKPIsRow | undefined) ?? null
      : ((data as DashboardKPIsRow | null) ?? null)

    if (!row) {
      return emptyKPIs()
    }

    return {
      total_neighborhoods: toInt(row.total_neighborhoods),
      avg_score: toNumOrNull(row.avg_score),
      opportunities_count: toInt(row.opportunities_count),
      risks_count: toInt(row.risks_count),
      active_alerts: toInt(row.active_alerts),
      total_transactions: toInt(row.total_transactions),
      avg_price_per_sqm: toNumOrNull(row.avg_price_per_sqm),
      last_updated: row.last_updated ?? null,
    }
  } catch (err) {
    console.error('[dashboard.service] getDashboardKPIs failed:', err)
    throw err
  }
}
