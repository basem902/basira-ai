// ── User Roles ───────────────────────────────────────────────────────────────

export const ROLES = {
  ADMIN: 'admin',
  ANALYST: 'analyst',
  INVESTOR: 'investor',
  DEVELOPER_CLIENT: 'developer_client',
  ADVISORY_CLIENT: 'advisory_client',
} as const

export type Role = (typeof ROLES)[keyof typeof ROLES]

export const ROLE_LABELS: Record<Role, string> = {
  [ROLES.ADMIN]: 'مدير النظام',
  [ROLES.ANALYST]: 'محلل',
  [ROLES.INVESTOR]: 'مستثمر',
  [ROLES.DEVELOPER_CLIENT]: 'عميل تطوير',
  [ROLES.ADVISORY_CLIENT]: 'عميل استشاري',
}

// ── Organization Member Roles ────────────────────────────────────────────────

export const ORG_MEMBER_ROLES = {
  OWNER: 'owner',
  ADMIN: 'admin',
  MEMBER: 'member',
} as const

export type OrgMemberRole = (typeof ORG_MEMBER_ROLES)[keyof typeof ORG_MEMBER_ROLES]

export const ORG_MEMBER_ROLE_LABELS: Record<OrgMemberRole, string> = {
  [ORG_MEMBER_ROLES.OWNER]: 'مالك',
  [ORG_MEMBER_ROLES.ADMIN]: 'مدير',
  [ORG_MEMBER_ROLES.MEMBER]: 'عضو',
}

// ── Market Phases ────────────────────────────────────────────────────────────

export const MARKET_PHASES = {
  RECOVERY: 'recovery',
  EXPANSION: 'expansion',
  PEAK: 'peak',
  CORRECTION: 'correction',
  STAGNATION: 'stagnation',
} as const

export type MarketPhase = (typeof MARKET_PHASES)[keyof typeof MARKET_PHASES]

export const MARKET_PHASE_CONFIG: Record<
  MarketPhase,
  { label: string; color: string; bgColor: string }
> = {
  [MARKET_PHASES.RECOVERY]: {
    label: 'تعافي',
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-100 dark:bg-blue-900/30',
  },
  [MARKET_PHASES.EXPANSION]: {
    label: 'توسع',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
  },
  [MARKET_PHASES.PEAK]: {
    label: 'ذروة',
    color: 'text-amber-600 dark:text-amber-400',
    bgColor: 'bg-amber-100 dark:bg-amber-900/30',
  },
  [MARKET_PHASES.CORRECTION]: {
    label: 'تصحيح',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
  },
  [MARKET_PHASES.STAGNATION]: {
    label: 'ركود',
    color: 'text-gray-600 dark:text-gray-400',
    bgColor: 'bg-gray-100 dark:bg-gray-800/30',
  },
}

// ── Scoring Thresholds ───────────────────────────────────────────────────────

export const SCORING_THRESHOLDS = {
  EXCELLENT: { min: 80, max: 100, label: 'ممتاز', color: 'text-emerald-600 dark:text-emerald-400' },
  GOOD: { min: 60, max: 79, label: 'جيد', color: 'text-blue-600 dark:text-blue-400' },
  FAIR: { min: 40, max: 59, label: 'مقبول', color: 'text-amber-600 dark:text-amber-400' },
  WEAK: { min: 20, max: 39, label: 'ضعيف', color: 'text-orange-600 dark:text-orange-400' },
  POOR: { min: 0, max: 19, label: 'سيئ', color: 'text-red-600 dark:text-red-400' },
} as const

/**
 * Returns the scoring tier for a given score (0-100).
 */
export function getScoringTier(score: number) {
  if (score >= SCORING_THRESHOLDS.EXCELLENT.min) return SCORING_THRESHOLDS.EXCELLENT
  if (score >= SCORING_THRESHOLDS.GOOD.min) return SCORING_THRESHOLDS.GOOD
  if (score >= SCORING_THRESHOLDS.FAIR.min) return SCORING_THRESHOLDS.FAIR
  if (score >= SCORING_THRESHOLDS.WEAK.min) return SCORING_THRESHOLDS.WEAK
  return SCORING_THRESHOLDS.POOR
}

// ── Cities ───────────────────────────────────────────────────────────────────

export interface City {
  id: string
  nameAr: string
  nameEn: string
  isPrimary: boolean
}

export const CITIES: City[] = [
  { id: 'jeddah', nameAr: 'جدة', nameEn: 'Jeddah', isPrimary: true },
  { id: 'riyadh', nameAr: 'الرياض', nameEn: 'Riyadh', isPrimary: false },
  { id: 'dammam', nameAr: 'الدمام', nameEn: 'Dammam', isPrimary: false },
  { id: 'makkah', nameAr: 'مكة المكرمة', nameEn: 'Makkah', isPrimary: false },
]

export const DEFAULT_CITY = CITIES[0] // Jeddah

// ── Property Types ───────────────────────────────────────────────────────────

export interface PropertyType {
  id: string
  labelAr: string
  labelEn: string
}

export const PROPERTY_TYPES: PropertyType[] = [
  { id: 'apartment', labelAr: 'شقة', labelEn: 'Apartment' },
  { id: 'villa', labelAr: 'فيلا', labelEn: 'Villa' },
  { id: 'residential_land', labelAr: 'أرض سكنية', labelEn: 'Residential Land' },
  { id: 'commercial_land', labelAr: 'أرض تجارية', labelEn: 'Commercial Land' },
  { id: 'office', labelAr: 'مكتب', labelEn: 'Office' },
]

// ── Pagination ───────────────────────────────────────────────────────────────

export const DEFAULT_PAGINATION = {
  PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  FIRST_PAGE: 1,
} as const

// ── App Configuration ────────────────────────────────────────────────────────

export const APP_CONFIG = {
  name: 'بصيرة',
  nameEn: 'Basira',
  description: 'منصة الذكاء العقاري',
  descriptionEn: 'Real Estate Intelligence Platform',
  defaultLanguage: 'ar',
  defaultDirection: 'rtl' as const,
  defaultCurrency: 'SAR',
  defaultCity: 'jeddah',
} as const

// ── Routes ───────────────────────────────────────────────────────────────────

export const ROUTES = {
  // Public
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  AUTH_CALLBACK: '/auth/callback',
  ONBOARDING: '/onboarding',

  // App (authenticated)
  DASHBOARD: '/dashboard',
  NEIGHBORHOODS: '/intelligence/neighborhoods',
  NEIGHBORHOOD_DETAIL: (id: string) => `/intelligence/neighborhoods/${id}`,
  PRICING: '/pricing',
  INSIGHTS: '/insights',
  WATCHTOWER: '/watchtower',
  WATCHLISTS: '/watchlists',
  REPORTS: '/reports',
  REPORT_DETAIL: (id: string) => `/reports/${id}`,
  INVESTMENT_MEMOS: '/investment-memos',
  MEMO_DETAIL: (id: string) => `/investment-memos/${id}`,
  LAND_ASSISTANT: '/land-assistant',
  SCENARIO_SIMULATOR: '/scenario-simulator',
  SETTINGS: '/settings',
  PROFILE: '/profile',

  // Admin
  ADMIN_IMPORTS: '/admin/imports',
  ADMIN_IMPORT_DETAIL: (id: string) => `/admin/imports/${id}`,
} as const

// ── Route Classification ─────────────────────────────────────────────────────

export const PUBLIC_ROUTES: string[] = [
  ROUTES.HOME,
  ROUTES.LOGIN,
  ROUTES.SIGNUP,
  ROUTES.FORGOT_PASSWORD,
  ROUTES.RESET_PASSWORD,
  ROUTES.AUTH_CALLBACK,
]

export const PROTECTED_ROUTES: string[] = [
  ROUTES.DASHBOARD,
  ROUTES.NEIGHBORHOODS,
  ROUTES.PRICING,
  ROUTES.INSIGHTS,
  ROUTES.WATCHTOWER,
  ROUTES.WATCHLISTS,
  ROUTES.REPORTS,
  ROUTES.INVESTMENT_MEMOS,
  ROUTES.LAND_ASSISTANT,
  ROUTES.SCENARIO_SIMULATOR,
  ROUTES.SETTINGS,
  ROUTES.PROFILE,
]

export const ADMIN_ROUTES: string[] = [
  ROUTES.ADMIN_IMPORTS,
]
