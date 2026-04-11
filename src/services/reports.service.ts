/**
 * Basira AI - Reports Service
 * خدمة التقارير — ادارة التقارير والاقسام والعلامات التجارية والروابط المشتركة
 */

import { createClient } from '@/lib/supabase/server'
import type {
  Report,
  ReportSection,
  ReportWithSections,
  ReportBrandingProfile,
  SharedReportLink,
  ReportStatus,
  ReportType,
} from '@/types/database'
import type { Pagination, PaginatedResponse, FilterParams } from '@/types/common'
import type { CreateReportInput, CreateReportSectionInput, SharedReportView } from '@/types/reports'

// ============================================================================
// التقارير — Reports
// ============================================================================

/**
 * الحصول على قائمة التقارير لمنظمة مع فلاتر وتقسيم صفحات
 */
export async function getReports(
  organizationId: string,
  filters?: FilterParams,
  pagination?: Pagination
): Promise<PaginatedResponse<Report>> {
  try {
    const supabase = await createClient()
    const page = pagination?.page ?? 1
    const perPage = pagination?.per_page ?? 20
    const from = (page - 1) * perPage
    const to = from + perPage - 1

    let query = supabase
      .from('reports')
      .select('*', { count: 'exact' })
      .eq('organization_id', organizationId)
      .order('updated_at', { ascending: false })

    if (filters?.status) {
      query = query.eq('status', filters.status as ReportStatus)
    }
    if (filters?.type) {
      query = query.eq('type', filters.type as ReportType)
    }
    if (filters?.neighborhood_id) {
      query = query.eq('neighborhood_id', filters.neighborhood_id)
    }
    if (filters?.search) {
      query = query.or(
        `title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`
      )
    }

    query = query.range(from, to)

    const { data, error, count } = await query

    if (error) throw error

    const total = count ?? 0
    const totalPages = Math.ceil(total / perPage)

    return {
      data: data ?? [],
      total,
      page,
      per_page: perPage,
      total_pages: totalPages,
      has_next: page < totalPages,
      has_prev: page > 1,
    }
  } catch (err) {
    console.error('[reports.service] getReports failed:', err)
    throw new Error(
      `فشل جلب قائمة التقارير للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * الحصول على تقرير واحد بالمعرف مع الاقسام والعلامة التجارية
 * مفلتر بالمنظمة لمنع الوصول عبر المنظمات.
 */
export async function getReportById(
  id: string,
  organizationId: string
): Promise<ReportWithSections & { branding: ReportBrandingProfile | null }> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('reports')
      .select(
        `
      *,
      sections:report_sections (*)
    `
      )
      .eq('id', id)
      .eq('organization_id', organizationId)
      .single()

    if (error) throw error

    // جلب العلامة التجارية اذا وجدت (مفلترة بالمنظمة ايضا)
    let branding: ReportBrandingProfile | null = null
    if (data.branding_profile_id) {
      const { data: brandingData } = await supabase
        .from('report_branding_profiles')
        .select('*')
        .eq('id', data.branding_profile_id)
        .eq('organization_id', organizationId)
        .maybeSingle()

      branding = brandingData
    }

    // ترتيب الاقسام
    const sections = ((data.sections ?? []) as ReportSection[]).sort(
      (a, b) => a.sort_order - b.sort_order
    )

    return {
      ...data,
      sections,
      branding,
    } as ReportWithSections & { branding: ReportBrandingProfile | null }
  } catch (err) {
    console.error('[reports.service] getReportById failed:', err)
    throw new Error(
      `فشل جلب التقرير (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// ادارة التقارير — Report Management
// ============================================================================

/**
 * انشاء تقرير جديد
 */
export async function createReport(
  organizationId: string,
  createdBy: string,
  input: CreateReportInput
): Promise<Report> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('reports')
    .insert({
      organization_id: organizationId,
      created_by: createdBy,
      title: input.title,
      description: input.description ?? null,
      type: input.type,
      status: 'draft' as ReportStatus,
      neighborhood_id: input.neighborhood_id ?? null,
      branding_profile_id: input.branding_profile_id ?? null,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * تحديث تقرير
 */
export async function updateReport(
  id: string,
  organizationId: string,
  data: Partial<{
    title: string
    description: string | null
    type: ReportType
    status: ReportStatus
    neighborhood_id: string | null
    branding_profile_id: string | null
    metadata: Record<string, unknown> | null
  }>
): Promise<Report> {
  try {
    const supabase = await createClient()

    const { data: report, error } = await supabase
      .from('reports')
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('organization_id', organizationId)
      .select()
      .single()

    if (error) throw error
    return report
  } catch (err) {
    console.error('[reports.service] updateReport failed:', err)
    throw new Error(
      `فشل تحديث التقرير (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

/**
 * حذف تقرير مع اقسامه وروابطه ضمن نطاق المنظمة
 */
export async function deleteReport(
  id: string,
  organizationId: string
): Promise<void> {
  try {
    const supabase = await createClient()

    // التحقق من ان التقرير يخص المنظمة قبل الحذف
    const { data: owned, error: checkError } = await supabase
      .from('reports')
      .select('id')
      .eq('id', id)
      .eq('organization_id', organizationId)
      .single()

    if (checkError || !owned) {
      throw new Error('التقرير غير موجود او لا يخص هذه المنظمة')
    }

    // حذف الروابط المشتركة
    await supabase
      .from('shared_report_links')
      .delete()
      .eq('report_id', id)
      .eq('organization_id', organizationId)

    // حذف الاقسام
    await supabase.from('report_sections').delete().eq('report_id', id)

    const { error } = await supabase
      .from('reports')
      .delete()
      .eq('id', id)
      .eq('organization_id', organizationId)

    if (error) throw error
  } catch (err) {
    console.error('[reports.service] deleteReport failed:', err)
    throw new Error(
      `فشل حذف التقرير (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// اقسام التقرير — Report Sections
// ============================================================================

/**
 * اضافة قسم جديد لتقرير
 */
export async function addSection(input: CreateReportSectionInput): Promise<ReportSection> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('report_sections')
    .insert({
      report_id: input.report_id,
      title: input.title,
      content: input.content,
      sort_order: input.sort_order,
      section_type: input.section_type,
      data: input.data ?? null,
    })
    .select()
    .single()

  if (error) throw error

  // تحديث تاريخ تعديل التقرير
  await supabase
    .from('reports')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', input.report_id)

  return data
}

/**
 * تحديث قسم
 */
export async function updateSection(
  id: string,
  data: Partial<{
    title: string
    content: string
    sort_order: number
    section_type: string
    data: Record<string, unknown> | null
  }>
): Promise<ReportSection> {
  const supabase = await createClient()

  const { data: section, error } = await supabase
    .from('report_sections')
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return section
}

/**
 * حذف قسم
 */
export async function deleteSection(id: string): Promise<void> {
  const supabase = await createClient()

  const { error } = await supabase
    .from('report_sections')
    .delete()
    .eq('id', id)

  if (error) throw error
}

/**
 * اعادة ترتيب اقسام تقرير
 */
export async function reorderSections(
  reportId: string,
  sectionIds: string[]
): Promise<void> {
  const supabase = await createClient()

  // تحديث ترتيب كل قسم
  const updates = sectionIds.map((sectionId, index) =>
    supabase
      .from('report_sections')
      .update({ sort_order: index + 1, updated_at: new Date().toISOString() })
      .eq('id', sectionId)
      .eq('report_id', reportId)
  )

  const results = await Promise.all(updates)
  const firstError = results.find((r) => r.error)
  if (firstError?.error) throw firstError.error

  // تحديث تاريخ تعديل التقرير
  await supabase
    .from('reports')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', reportId)
}

// ============================================================================
// ملفات العلامة التجارية — Branding Profiles
// ============================================================================

/**
 * الحصول على ملفات العلامة التجارية لمنظمة
 */
export async function getBrandingProfiles(
  organizationId: string
): Promise<ReportBrandingProfile[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('report_branding_profiles')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

/**
 * انشاء ملف علامة تجارية
 */
export async function createBrandingProfile(data: {
  organization_id: string
  name: string
  logo_url?: string
  primary_color?: string
  secondary_color?: string
  font_family?: string
  footer_text?: string
}): Promise<ReportBrandingProfile> {
  const supabase = await createClient()

  const { data: profile, error } = await supabase
    .from('report_branding_profiles')
    .insert({
      organization_id: data.organization_id,
      name: data.name,
      logo_url: data.logo_url ?? null,
      primary_color: data.primary_color ?? null,
      secondary_color: data.secondary_color ?? null,
      font_family: data.font_family ?? null,
      footer_text: data.footer_text ?? null,
    })
    .select()
    .single()

  if (error) throw error
  return profile
}

// ============================================================================
// الروابط المشتركة — Shared Links
// ============================================================================

/**
 * انشاء رابط مشترك لتقرير
 */
export async function createSharedLink(
  reportId: string,
  organizationId: string,
  expiresInDays?: number
): Promise<SharedReportLink> {
  const supabase = await createClient()

  // توليد رمز فريد
  const token = generateToken()

  const expiresAt = expiresInDays
    ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
    : null

  const { data, error } = await supabase
    .from('shared_report_links')
    .insert({
      report_id: reportId,
      organization_id: organizationId,
      token,
      is_active: true,
      expires_at: expiresAt,
      view_count: 0,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * الحصول على تقرير مشترك من الرمز (للعرض العام)
 */
export async function getSharedReport(token: string): Promise<SharedReportView | null> {
  const supabase = await createClient()

  // البحث عن الرابط المشترك
  const { data: link, error: linkError } = await supabase
    .from('shared_report_links')
    .select('*')
    .eq('token', token)
    .eq('is_active', true)
    .single()

  if (linkError || !link) return null

  // التحقق من الصلاحية
  if (link.expires_at && new Date(link.expires_at) < new Date()) {
    return null
  }

  // تحديث عدد المشاهدات
  await supabase
    .from('shared_report_links')
    .update({ view_count: (link.view_count ?? 0) + 1 })
    .eq('id', link.id)

  // جلب التقرير والاقسام
  const { data: report, error: reportError } = await supabase
    .from('reports')
    .select(`
      title,
      description,
      type,
      published_at,
      sections:report_sections (
        title,
        content,
        sort_order,
        section_type
      )
    `)
    .eq('id', link.report_id)
    .single()

  if (reportError || !report) return null

  // جلب العلامة التجارية
  let branding = null
  const { data: reportFull } = await supabase
    .from('reports')
    .select('branding_profile_id')
    .eq('id', link.report_id)
    .single()

  if (reportFull?.branding_profile_id) {
    const { data: brandingData } = await supabase
      .from('report_branding_profiles')
      .select('*')
      .eq('id', reportFull.branding_profile_id)
      .single()

    if (brandingData) {
      branding = {
        logo_url: brandingData.logo_url,
        primary_color: brandingData.primary_color ?? '#1E3A5F',
        secondary_color: brandingData.secondary_color ?? '#D4AF37',
        font_family: brandingData.font_family ?? 'IBM Plex Sans Arabic',
        footer_text: brandingData.footer_text ?? '',
        company_name: brandingData.name,
        company_name_ar: brandingData.name,
      }
    }
  }

  const sections = ((report.sections ?? []) as {
    title: string
    content: string
    sort_order: number
    section_type: string
  }[]).sort((a, b) => a.sort_order - b.sort_order)

  return {
    title: report.title,
    description: report.description,
    type: report.type,
    sections,
    branding,
    published_at: report.published_at,
  }
}

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * توليد رمز فريد للرابط المشترك
 */
function generateToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let token = ''
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return token
}
