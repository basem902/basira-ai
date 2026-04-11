/**
 * Basira AI - Insights Service
 * خدمة الرؤى الذكية — ادارة وتوليد الرؤى بالذكاء الاصطناعي
 */

import { createClient } from '@/lib/supabase/server'
import type { GeneratedInsight, InsightType, InsightStatus } from '@/types/database'
import { toJsonb } from '@/types/database'
import type { Pagination, PaginatedResponse, FilterParams } from '@/types/common'
import type { GeneratedInsightInput, GeneratedInsightOutput, InsightMetadata } from '@/types/insights'

// ============================================================================
// قائمة الرؤى — Insight Listings
// ============================================================================

/**
 * الحصول على قائمة الرؤى لمنظمة مع فلاتر وتقسيم صفحات
 */
export async function getInsights(
  organizationId: string,
  filters?: FilterParams,
  pagination?: Pagination
): Promise<PaginatedResponse<GeneratedInsight>> {
  try {
    const supabase = await createClient()
    const page = pagination?.page ?? 1
    const perPage = pagination?.per_page ?? 20
    const from = (page - 1) * perPage
    const to = from + perPage - 1

    let query = supabase
      .from('generated_insights')
      .select('*', { count: 'exact' })
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })

    // تطبيق الفلاتر
    if (filters?.status) {
      query = query.eq('status', filters.status as InsightStatus)
    }
    if (filters?.neighborhood_id) {
      query = query.eq('neighborhood_id', filters.neighborhood_id)
    }
    if (filters?.search) {
      query = query.or(
        `title.ilike.%${filters.search}%,content.ilike.%${filters.search}%`
      )
    }

    // فلتر حسب النوع
    const insightType = filters?.type ?? filters?.insight_type
    if (insightType) {
      query = query.eq('type', insightType as InsightType)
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
    console.error('[insights.service] getInsights failed:', err)
    throw new Error(
      `فشل جلب قائمة الرؤى للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// تفاصيل رؤية — Insight Details
// ============================================================================

/**
 * الحصول على رؤية واحدة بالمعرف ضمن نطاق المنظمة
 */
export async function getInsightById(
  id: string,
  organizationId: string
): Promise<GeneratedInsight> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('generated_insights')
      .select('*')
      .eq('id', id)
      .eq('organization_id', organizationId)
      .single()

    if (error) throw error
    return data
  } catch (err) {
    console.error('[insights.service] getInsightById failed:', err)
    throw new Error(
      `فشل جلب الرؤية (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// توليد رؤية — Generate Insight
// ============================================================================

/**
 * توليد رؤية جديدة باستخدام القوالب او الذكاء الاصطناعي
 *
 * في الاصدار الاول: يستخدم نظام القوالب
 * المستقبل: تكامل مع LLM
 */
export async function generateInsight(
  type: InsightType,
  neighborhoodId: string,
  organizationId: string
): Promise<GeneratedInsight> {
  try {
    const supabase = await createClient()

    const startTime = Date.now()

  // 1. جلب بيانات السياق
  const { data: neighborhood, error: nbError } = await supabase
    .from('neighborhoods')
    .select(`
      *,
      city:cities (name_ar)
    `)
    .eq('id', neighborhoodId)
    .single()

  if (nbError) throw nbError

  // 2. جلب الدرجات (مفلترة بالمنظمة)
  const { data: scores } = await supabase
    .from('area_scores')
    .select('*')
    .eq('neighborhood_id', neighborhoodId)
    .eq('organization_id', organizationId)
    .order('calculated_at', { ascending: false })
    .limit(1)
    .single()

  // 3. جلب مرحلة السوق (مفلترة بالمنظمة)
  const { data: phase } = await supabase
    .from('area_market_phases')
    .select('phase')
    .eq('neighborhood_id', neighborhoodId)
    .eq('organization_id', organizationId)
    .single()

  // 4. جلب بيانات الاسعار (مفلترة بالمنظمة)
  const { data: transactions } = await supabase
    .from('market_transactions')
    .select('price_per_sqm, transaction_date')
    .eq('neighborhood_id', neighborhoodId)
    .eq('organization_id', organizationId)
    .order('transaction_date', { ascending: false })
    .limit(50)

  const prices = (transactions ?? []).map((t) => t.price_per_sqm).filter((p): p is number => p > 0)
  const avgPrice = prices.length > 0 ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0

  const cityName = (neighborhood.city as { name_ar: string })?.name_ar ?? ''
  const nbName = neighborhood.name_ar

  // 5. توليد المحتوى بالقوالب
  const generated = generateByTemplate(type, {
    neighborhood_name_ar: nbName,
    city_name_ar: cityName,
    overall_score: scores?.overall_score ?? 0,
    momentum_score: scores?.momentum_score ?? 0,
    risk_score: scores?.risk_score ?? 0,
    opportunity_score: scores?.opportunity_score ?? 0,
    liquidity_score: scores?.liquidity_score ?? 0,
    pricing_confidence: scores?.pricing_confidence ?? 0,
    market_phase: phase?.phase ?? 'stable',
    avg_price: avgPrice,
    transaction_count: prices.length,
  })

  const metadata: InsightMetadata = {
    generation_method: 'template',
    template_id: type,
    model_id: null,
    engine_version: '1.0.0',
    generation_time_ms: Date.now() - startTime,
    data_points_count: prices.length,
    data_period: {
      from: transactions?.[transactions.length - 1]?.transaction_date ?? '',
      to: transactions?.[0]?.transaction_date ?? '',
    },
    confidence_score: scores?.pricing_confidence ?? 0,
    warnings: null,
  }

  // 6. حفظ الرؤية في قاعدة البيانات
  const { data: insight, error: insertError } = await supabase
    .from('generated_insights')
    .insert({
      organization_id: organizationId,
      type,
      title: generated.title,
      content: generated.content,
      data: toJsonb(metadata),
      neighborhood_id: neighborhoodId,
      status: 'published' as InsightStatus,
    })
    .select()
    .single()

    if (insertError) throw insertError
    return insight
  } catch (err) {
    console.error('[insights.service] generateInsight failed:', err)
    throw new Error(
      `فشل توليد الرؤية (type=${type}, neighborhoodId=${neighborhoodId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// حذف رؤية — Delete Insight
// ============================================================================

/**
 * حذف رؤية بالمعرف ضمن نطاق المنظمة
 */
export async function deleteInsight(
  id: string,
  organizationId: string
): Promise<void> {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('generated_insights')
      .delete()
      .eq('id', id)
      .eq('organization_id', organizationId)

    if (error) throw error
  } catch (err) {
    console.error('[insights.service] deleteInsight failed:', err)
    throw new Error(
      `فشل حذف الرؤية (${id}) للمنظمة (${organizationId}): ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

interface TemplateContext {
  neighborhood_name_ar: string
  city_name_ar: string
  overall_score: number
  momentum_score: number
  risk_score: number
  opportunity_score: number
  liquidity_score: number
  pricing_confidence: number
  market_phase: string
  avg_price: number
  transaction_count: number
}

/**
 * توليد رؤية باستخدام القوالب العربية
 */
function generateByTemplate(
  type: InsightType,
  ctx: TemplateContext
): GeneratedInsightOutput {
  const phaseLabels: Record<string, string> = {
    rising: 'صاعد',
    stable: 'مستقر',
    overheated: 'محموم',
    weak: 'ضعيف',
    early_opportunity: 'فرصة مبكرة',
  }
  const phaseLabel = phaseLabels[ctx.market_phase] ?? 'غير محدد'

  switch (type) {
    case 'executive_summary':
      return {
        title: `ملخص تنفيذي - ${ctx.neighborhood_name_ar}، ${ctx.city_name_ar}`,
        content: `يسجل حي ${ctx.neighborhood_name_ar} في ${ctx.city_name_ar} درجة كلية ${ctx.overall_score} من 100 مع مرحلة سوق "${phaseLabel}". بلغ متوسط سعر المتر المربع ${ctx.avg_price.toLocaleString()} ريال بناء على ${ctx.transaction_count} صفقة. درجة الزخم ${ctx.momentum_score} والسيولة ${ctx.liquidity_score} ومستوى المخاطر ${ctx.risk_score}.`,
        sections: [],
        metadata: {} as InsightMetadata,
      }

    case 'neighborhood_diagnosis':
      return {
        title: `تشخيص حي ${ctx.neighborhood_name_ar}`,
        content: `تحليل شامل لحي ${ctx.neighborhood_name_ar} في ${ctx.city_name_ar}: الدرجة الكلية ${ctx.overall_score}، الفرصة ${ctx.opportunity_score}، المخاطر ${ctx.risk_score}. مرحلة السوق الحالية "${phaseLabel}" مع ثقة تسعير ${ctx.pricing_confidence}%.`,
        sections: [],
        metadata: {} as InsightMetadata,
      }

    case 'pricing_narrative':
      return {
        title: `تفسير التسعير - ${ctx.neighborhood_name_ar}`,
        content: `يبلغ متوسط سعر المتر المربع في حي ${ctx.neighborhood_name_ar} ${ctx.avg_price.toLocaleString()} ريال. مرحلة السوق "${phaseLabel}" مع درجة زخم ${ctx.momentum_score} وثقة تسعير ${ctx.pricing_confidence}%. عدد الصفقات المحللة: ${ctx.transaction_count}.`,
        sections: [],
        metadata: {} as InsightMetadata,
      }

    case 'investment_memo':
      return {
        title: `مذكرة استثمارية - ${ctx.neighborhood_name_ar}`,
        content: `فرصة استثمارية في حي ${ctx.neighborhood_name_ar}، ${ctx.city_name_ar}. درجة الفرصة ${ctx.opportunity_score} من 100 مع مخاطر بمستوى ${ctx.risk_score}. السوق في مرحلة "${phaseLabel}" ومتوسط السعر ${ctx.avg_price.toLocaleString()} ريال/م\u00b2.`,
        sections: [],
        metadata: {} as InsightMetadata,
      }

    case 'feasibility_summary':
      return {
        title: `ملخص جدوى - ${ctx.neighborhood_name_ar}`,
        content: `تقييم جدوى في حي ${ctx.neighborhood_name_ar}: الدرجة الكلية ${ctx.overall_score}، السيولة ${ctx.liquidity_score}، ثقة التسعير ${ctx.pricing_confidence}%. متوسط الاسعار ${ctx.avg_price.toLocaleString()} ريال/م\u00b2 في سوق "${phaseLabel}".`,
        sections: [],
        metadata: {} as InsightMetadata,
      }

    default:
      return {
        title: `رؤية - ${ctx.neighborhood_name_ar}`,
        content: `تحليل عام لحي ${ctx.neighborhood_name_ar} في ${ctx.city_name_ar}.`,
        sections: [],
        metadata: {} as InsightMetadata,
      }
  }
}
