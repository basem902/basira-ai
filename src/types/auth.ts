/**
 * Basira AI - Auth Types
 * انواع المصادقة وادارة الجلسات
 */

import type { UserRole, OrgMemberRole } from './database';

// ============================================================================
// المستخدم والجلسة — User & Session
// ============================================================================

/** المستخدم المصادق عليه */
export interface AuthUser {
  /** معرف المستخدم */
  id: string;
  /** البريد الالكتروني */
  email: string;
  /** الاسم الكامل */
  full_name: string | null;
  /** رابط الصورة الشخصية */
  avatar_url: string | null;
  /** الدور في المنصة */
  role: UserRole;
  /** اللغة المفضلة */
  preferred_language: string;
  /** هل اكمل عملية الاعداد */
  has_completed_onboarding: boolean;
}

/** الجلسة المصادق عليها */
export interface AuthSession {
  /** رمز الوصول */
  access_token: string;
  /** رمز التحديث */
  refresh_token: string;
  /** تاريخ انتهاء الصلاحية */
  expires_at: number;
  /** بيانات المستخدم */
  user: AuthUser;
}

/** سياق المنظمة الحالية */
export interface OrgContext {
  /** معرف المنظمة */
  organization_id: string;
  /** اسم المنظمة */
  organization_name: string;
  /** اسم المنظمة بالعربية */
  organization_name_ar: string | null;
  /** الرابط المختصر */
  organization_slug: string;
  /** دور المستخدم في المنظمة */
  member_role: OrgMemberRole;
  /** خطة الاشتراك */
  plan: string;
}

// ============================================================================
// بيانات الادخال — Auth Payloads
// ============================================================================

/** بيانات التسجيل */
export interface SignUpPayload {
  /** البريد الالكتروني */
  email: string;
  /** كلمة المرور */
  password: string;
  /** الاسم الكامل */
  full_name: string;
  /** اللغة المفضلة (اختياري — الافتراضي: ar) */
  preferred_language?: string;
}

/** بيانات تسجيل الدخول */
export interface SignInPayload {
  /** البريد الالكتروني */
  email: string;
  /** كلمة المرور */
  password: string;
}

/** بيانات طلب اعادة تعيين كلمة المرور */
export interface ResetPasswordPayload {
  /** البريد الالكتروني */
  email: string;
}

/** بيانات تعيين كلمة المرور الجديدة */
export interface UpdatePasswordPayload {
  /** كلمة المرور الجديدة */
  new_password: string;
}

/** بيانات اعداد الحساب بعد التسجيل */
export interface OnboardingPayload {
  /** اسم المنظمة */
  organization_name: string;
  /** اسم المنظمة بالعربية (اختياري) */
  organization_name_ar?: string;
  /** الدور المختار */
  role: UserRole;
}

/** بيانات تحديث الملف الشخصي */
export interface UpdateProfilePayload {
  /** الاسم الكامل */
  full_name?: string;
  /** رابط الصورة الشخصية */
  avatar_url?: string;
  /** اللغة المفضلة */
  preferred_language?: string;
}

// ============================================================================
// حالة المصادقة — Auth State
// ============================================================================

/** حالة تحميل المصادقة */
export type AuthLoadingState = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

/** حالة المصادقة الكاملة */
export interface AuthState {
  /** المستخدم الحالي */
  user: AuthUser | null;
  /** الجلسة الحالية */
  session: AuthSession | null;
  /** سياق المنظمة */
  org_context: OrgContext | null;
  /** حالة التحميل */
  status: AuthLoadingState;
  /** رسالة الخطأ */
  error: string | null;
}

/** الحالة الابتدائية للمصادقة */
export const INITIAL_AUTH_STATE: AuthState = {
  user: null,
  session: null,
  org_context: null,
  status: 'idle',
  error: null,
};

// ============================================================================
// اجراءات المصادقة — Auth Actions (للمزود)
// ============================================================================

/** واجهة اجراءات المصادقة المتاحة عبر AuthProvider */
export interface AuthActions {
  /** تسجيل الدخول */
  signIn: (payload: SignInPayload) => Promise<void>;
  /** انشاء حساب جديد */
  signUp: (payload: SignUpPayload) => Promise<void>;
  /** تسجيل الخروج */
  signOut: () => Promise<void>;
  /** طلب اعادة تعيين كلمة المرور */
  resetPassword: (payload: ResetPasswordPayload) => Promise<void>;
  /** تعيين كلمة المرور الجديدة */
  updatePassword: (payload: UpdatePasswordPayload) => Promise<void>;
  /** تحديث الملف الشخصي */
  updateProfile: (payload: UpdateProfilePayload) => Promise<void>;
  /** اكمال عملية الاعداد */
  completeOnboarding: (payload: OnboardingPayload) => Promise<void>;
  /** تحديث حالة المصادقة */
  refreshSession: () => Promise<void>;
}

/** سياق المصادقة الكامل (الحالة + الاجراءات) */
export type AuthContextValue = AuthState & AuthActions;
