/**
 * Basira AI - Auth Service
 * خدمة المصادقة وادارة الحسابات
 *
 * تدفقات: تسجيل دخول، تسجيل، خروج، اعادة كلمة المرور،
 * الملف الشخصي، واكمال الاعداد (onboarding)
 */

import { createClient } from '@/lib/supabase/server'
import type { Profile, Organization, OrganizationMember } from '@/types/database'
import type {
  SignInPayload,
  SignUpPayload,
  ResetPasswordPayload,
  UpdatePasswordPayload,
  UpdateProfilePayload,
  OnboardingPayload,
  AuthUser,
  OrgContext,
} from '@/types/auth'

// ============================================================================
// المصادقة — Authentication
// ============================================================================

/**
 * تسجيل الدخول بالبريد الالكتروني وكلمة المرور
 */
export async function signIn(payload: SignInPayload) {
  const supabase = await createClient()

  const { data, error } = await supabase.auth.signInWithPassword({
    email: payload.email,
    password: payload.password,
  })

  if (error) throw error
  return data
}

/**
 * انشاء حساب جديد مع انشاء ملف شخصي تلقائي
 */
export async function signUp(payload: SignUpPayload) {
  const supabase = await createClient()

  const { data, error } = await supabase.auth.signUp({
    email: payload.email,
    password: payload.password,
    options: {
      data: {
        full_name: payload.full_name,
        preferred_language: payload.preferred_language ?? 'ar',
      },
    },
  })

  if (error) throw error

  // ملاحظة: الجدول profiles يتم إنشاؤه تلقائياً عبر (Trigger) في قاعدة البيانات
  // بمجرد إتمام تسجيل المستخدم بنجاح، لذا لا نحتاج لاختراق الـ RLS هنا.

  return data
}

/**
 * تسجيل الخروج
 *
 * بعد ابطال الجلسة في Supabase، نحاول ابطال الصلاحية للكاش (layout root)
 * حتى لا يتسرب اي محتوى محمي بعد الخروج. `revalidatePath` يعمل فقط في
 * سياقات الخادم (Server Action / Route Handler)، لذا نستخدم استيراد
 * ديناميكي ونتجاهل اي خطأ اذا استُدعيت الدالة من سياق عميل.
 */
export async function signOut() {
  const supabase = await createClient()

  const { error } = await supabase.auth.signOut()
  if (error) throw error

  // افضل جهد — ابطال كاش الـ layout لمنع تسرب محتوى محمي
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
  } catch {
    // ليس في سياق Server Action / Route Handler — تجاوز بصمت
  }
}

/**
 * ارسال رابط اعادة تعيين كلمة المرور
 */
export async function sendPasswordReset(payload: ResetPasswordPayload) {
  const supabase = await createClient()

  const { error } = await supabase.auth.resetPasswordForEmail(payload.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/reset-password`,
  })

  if (error) throw error
}

/**
 * تحديث كلمة المرور (بعد فتح رابط اعادة التعيين)
 */
export async function updatePassword(payload: UpdatePasswordPayload) {
  const supabase = await createClient()

  const { error } = await supabase.auth.updateUser({
    password: payload.new_password,
  })

  if (error) throw error
}

// ============================================================================
// الجلسة والمستخدم — Session & User
// ============================================================================

/**
 * الحصول على الجلسة الحالية
 */
export async function getSession() {
  const supabase = await createClient()

  const { data: { session }, error } = await supabase.auth.getSession()
  if (error) throw error
  return session
}

/**
 * الحصول على المستخدم الحالي من auth
 */
export async function getUser() {
  const supabase = await createClient()

  const { data: { user }, error } = await supabase.auth.getUser()
  if (error) throw error
  return user
}

/**
 * الحصول على الملف الشخصي الكامل من جدول profiles
 */
export async function getProfile(userId: string): Promise<Profile> {
  const supabase = await createClient()

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) throw error
    if (!data) {
      throw new Error(`Profile not found for user ${userId}`)
    }
    return data as Profile
  } catch (err) {
    if (err instanceof Error) throw err
    throw new Error('Failed to fetch profile')
  }
}

/**
 * الحصول على بيانات المستخدم المصادق عليه بالكامل
 * يجمع بيانات auth مع الملف الشخصي
 */
export async function getAuthUser(): Promise<AuthUser | null> {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) return null

  // التحقق من وجود عضوية في منظمة (اكتمال الاعداد)
  const { count } = await supabase
    .from('organization_members')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  return {
    id: user.id,
    email: user.email ?? profile.email,
    full_name: profile.full_name,
    avatar_url: profile.avatar_url,
    role: profile.role,
    preferred_language: profile.preferred_language,
    has_completed_onboarding: (count ?? 0) > 0,
  }
}

// ============================================================================
// سياق المنظمة — Organization Context
// ============================================================================

/**
 * الحصول على سياق المنظمة للمستخدم الحالي
 */
export async function getOrgContext(userId: string): Promise<OrgContext | null> {
  const supabase = await createClient()

  const { data: membership, error } = await supabase
    .from('organization_members')
    .select(`
      role,
      organizations (
        id,
        name,
        name_ar,
        slug,
        plan
      )
    `)
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle()

  if (error || !membership) return null

  // Supabase's typed response for a nested relation can be either a single
  // row or an array depending on FK cardinality. Normalise safely instead of
  // reaching for `as unknown as Organization`.
  type OrgRow = Pick<Organization, 'id' | 'name' | 'name_ar' | 'slug' | 'plan'>
  const rawOrg = (membership as { organizations: OrgRow | OrgRow[] | null })
    .organizations
  const org: OrgRow | null = Array.isArray(rawOrg)
    ? rawOrg[0] ?? null
    : rawOrg ?? null

  if (!org) return null

  return {
    organization_id: org.id,
    organization_name: org.name,
    organization_name_ar: org.name_ar,
    organization_slug: org.slug,
    member_role: (membership as { role: OrgContext['member_role'] }).role,
    plan: org.plan,
  }
}

// ============================================================================
// الملف الشخصي — Profile Management
// ============================================================================

/**
 * تحديث الملف الشخصي
 */
export async function updateProfile(userId: string, payload: UpdateProfilePayload): Promise<Profile> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('profiles')
    .update({
      ...payload,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

// ============================================================================
// الاعداد — Onboarding
// ============================================================================

/**
 * اكمال عملية الاعداد: انشاء منظمة + عضوية + تحديث الدور
 */
export async function completeOnboarding(
  userId: string,
  payload: OnboardingPayload
): Promise<{ organization: Organization; membership: OrganizationMember }> {
  const supabase = await createClient()

  // انشاء slug من اسم المنظمة
  const slug = payload.organization_name
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 50)
    + '-' + Date.now().toString(36)

  // 1. انشاء المنظمة
  const { data: organization, error: orgError } = await supabase
    .from('organizations')
    .insert({
      name: payload.organization_name,
      name_ar: payload.organization_name_ar ?? null,
      slug,
      plan: 'starter',
      settings: { default_language: 'ar', notifications_enabled: true },
    })
    .select()
    .single()

  if (orgError) throw orgError

  // 2. انشاء العضوية (المالك)
  const { data: membership, error: memberError } = await supabase
    .from('organization_members')
    .insert({
      organization_id: organization.id,
      user_id: userId,
      role: 'owner',
    })
    .select()
    .single()

  if (memberError) throw memberError

  // 3. تحديث دور المستخدم في الملف الشخصي
  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      role: payload.role,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)

  if (profileError) throw profileError

  return { organization, membership }
}
