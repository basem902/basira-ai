/**
 * Basira AI - Database Types
 * انواع قاعدة البيانات الكاملة لمنصة بصيرة
 *
 * تطابق مخطط Supabase PostgreSQL مع سياسات RLS
 */

// ============================================================================
// 5.1 الهوية والمستأجرين — Identity & Tenancy
// ============================================================================

/** دور المستخدم في المنصة */
export type UserRole =
  | 'admin'
  | 'analyst'
  | 'investor'
  | 'developer_client'
  | 'advisory_client';

/** الملف الشخصي — يرتبط بـ auth.users */
export interface Profile {
  /** المعرف الفريد — يرجع الى auth.users.id */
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
  created_at: string;
  updated_at: string;
}

/** خطة الاشتراك للمنظمة */
export type OrganizationPlan = 'starter' | 'professional' | 'enterprise';

/** اعدادات المنظمة */
export interface OrganizationSettings {
  /** المدينة الافتراضية */
  default_city_id?: string;
  /** اللغة الافتراضية */
  default_language?: string;
  /** تفعيل الاشعارات */
  notifications_enabled?: boolean;
  [key: string]: unknown;
}

/** المنظمة */
export interface Organization {
  id: string;
  /** اسم المنظمة بالانجليزية */
  name: string;
  /** اسم المنظمة بالعربية */
  name_ar: string | null;
  /** الرابط المختصر — فريد */
  slug: string;
  /** رابط الشعار */
  logo_url: string | null;
  /** خطة الاشتراك */
  plan: OrganizationPlan;
  /** اعدادات مخصصة */
  settings: OrganizationSettings;
  created_at: string;
  updated_at: string;
}

/** دور العضو داخل المنظمة */
export type OrgMemberRole = 'owner' | 'admin' | 'member';

/** عضو في المنظمة */
export interface OrganizationMember {
  id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** معرف المستخدم */
  user_id: string;
  /** دور العضو في المنظمة */
  role: OrgMemberRole;
}

// ============================================================================
// 5.2 البيانات المرجعية — Reference Data
// ============================================================================

/** المدينة */
export interface City {
  id: string;
  /** اسم المدينة بالانجليزية */
  name: string;
  /** اسم المدينة بالعربية */
  name_ar: string;
  /** الرابط المختصر */
  slug: string;
  /** الدولة */
  country: string;
  /** هل هي مدينة رئيسية (مثل جدة) */
  is_primary: boolean;
}

/** المنطقة / الحي الرئيسي */
export interface District {
  id: string;
  /** معرف المدينة */
  city_id: string;
  /** الاسم بالانجليزية */
  name: string;
  /** الاسم بالعربية */
  name_ar: string;
  /** الرابط المختصر */
  slug: string;
}

/** الحي التفصيلي */
export interface Neighborhood {
  id: string;
  /** معرف المنطقة */
  district_id: string;
  /** معرف المدينة */
  city_id: string;
  /** الاسم بالانجليزية */
  name: string;
  /** الاسم بالعربية */
  name_ar: string;
  /** الرابط المختصر */
  slug: string;
  /** خط العرض */
  latitude: number | null;
  /** خط الطول */
  longitude: number | null;
  /** وصف الحي */
  description: string | null;
  /** وصف الحي بالعربية */
  description_ar: string | null;
}

/** تصنيف نوع العقار */
export type PropertyCategory = 'residential' | 'commercial' | 'land' | 'mixed';

/** نوع العقار */
export interface PropertyType {
  id: string;
  /** الاسم بالانجليزية */
  name: string;
  /** الاسم بالعربية */
  name_ar: string;
  /** الرابط المختصر */
  slug: string;
  /** التصنيف */
  category: PropertyCategory;
}

/** فئة الاصول */
export interface AssetClass {
  id: string;
  /** الاسم بالانجليزية */
  name: string;
  /** الاسم بالعربية */
  name_ar: string;
}

// ============================================================================
// 5.3 بيانات السوق — Market Data
// ============================================================================

/** مصدر بيانات الصفقة */
export type TransactionSource = 'rega' | 'manual' | 'import' | 'api';

/** صفقة عقارية */
export interface MarketTransaction {
  id: string;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف نوع العقار */
  property_type_id: string;
  /** معرف المنظمة — يحدد نطاق البيانات */
  organization_id: string;
  /** تاريخ الصفقة */
  transaction_date: string;
  /** السعر الاجمالي */
  price: number;
  /** المساحة بالمتر المربع */
  area_sqm: number;
  /** سعر المتر المربع */
  price_per_sqm: number;
  /** مصدر البيانات */
  source: TransactionSource;
  /** معرف الاستيراد الذي ادخل هذه الصفقة (FK → dataset_imports.id) */
  import_id: string | null;
  created_at: string;
}

/** المقاييس اليومية المجمعة للسوق */
export interface MarketMetricsDaily {
  id: string;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف نوع العقار */
  property_type_id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** التاريخ */
  date: string;
  /** متوسط السعر */
  avg_price: number;
  /** الوسيط */
  median_price: number;
  /** عدد الصفقات */
  transaction_count: number;
  /** اجمالي الحجم */
  volume: number;
  /** متوسط المساحة */
  avg_area: number;
}

/** تقييم المنطقة — الدرجات الست */
export interface AreaScore {
  id: string;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** الدرجة الكلية (0-100) */
  overall_score: number;
  /** درجة الفرصة (0-100) */
  opportunity_score: number;
  /** درجة المخاطر (0-100) */
  risk_score: number;
  /** درجة السيولة (0-100) */
  liquidity_score: number;
  /** درجة الزخم (0-100) */
  momentum_score: number;
  /** ثقة التسعير (0-100) */
  pricing_confidence: number;
  /** تاريخ الحساب */
  calculated_at: string;
}

/** نوع اشارة التسعير */
export type PricingSignalType =
  | 'price_surge'
  | 'price_drop'
  | 'high_demand'
  | 'low_supply'
  | 'price_correction'
  | 'undervalued'
  | 'overvalued';

/** مستوى الحدة */
export type SignalSeverity = 'low' | 'medium' | 'high' | 'critical';

/** اشارة تسعير */
export interface PricingSignal {
  id: string;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** نوع الاشارة */
  signal_type: PricingSignalType;
  /** القيمة الرقمية */
  value: number;
  /** مستوى الحدة */
  severity: SignalSeverity;
  /** وصف الاشارة */
  description: string | null;
  /** وصف الاشارة بالعربية */
  description_ar: string | null;
  created_at: string;
}

/** نوع اشارة المخاطر */
export type RiskSignalType =
  | 'volatility_spike'
  | 'liquidity_drop'
  | 'price_bubble'
  | 'oversupply'
  | 'regulatory_risk'
  | 'market_slowdown';

/** اشارة مخاطر */
export interface RiskSignal {
  id: string;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** نوع الاشارة */
  signal_type: RiskSignalType;
  /** القيمة الرقمية */
  value: number;
  /** مستوى الحدة */
  severity: SignalSeverity;
  /** وصف الاشارة */
  description: string | null;
  /** وصف الاشارة بالعربية */
  description_ar: string | null;
  created_at: string;
}

/** نوع اشارة الفرصة */
export type OpportunitySignalType =
  | 'undervalued_area'
  | 'early_momentum'
  | 'high_yield'
  | 'development_potential'
  | 'infrastructure_boost'
  | 'demand_surge';

/** اشارة فرصة */
export interface OpportunitySignal {
  id: string;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** نوع الاشارة */
  signal_type: OpportunitySignalType;
  /** القيمة الرقمية */
  value: number;
  /** مستوى الحدة */
  severity: SignalSeverity;
  /** وصف الاشارة */
  description: string | null;
  /** وصف الاشارة بالعربية */
  description_ar: string | null;
  created_at: string;
}

/** مرحلة السوق */
export type MarketPhase =
  | 'rising'
  | 'stable'
  | 'overheated'
  | 'weak'
  | 'early_opportunity';

/** مرحلة سوق المنطقة */
export interface AreaMarketPhase {
  id: string;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** المرحلة الحالية */
  phase: MarketPhase;
  /** بداية المرحلة */
  started_at: string;
  /** مستوى الثقة في التصنيف (0-100) */
  confidence: number;
}

// ============================================================================
// 5.4 الميزات — Features
// ============================================================================

// --- قوائم المتابعة ---

/** قائمة المتابعة */
export interface Watchlist {
  id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** معرف المنشئ */
  created_by: string;
  /** اسم القائمة */
  name: string;
  /** وصف القائمة */
  description: string | null;
  created_at: string;
  updated_at: string;
}

/** عنصر في قائمة المتابعة */
export interface WatchlistItem {
  id: string;
  /** معرف القائمة */
  watchlist_id: string;
  /** معرف الحي المُتابع */
  neighborhood_id: string;
  /** معرف نوع العقار (اختياري) */
  property_type_id: string | null;
  /** ملاحظة مرفقة */
  note: string | null;
  added_at: string;
}

// --- التنبيهات ---

/** نوع التنبيه */
export type AlertType =
  | 'price_change'
  | 'new_transaction'
  | 'score_change'
  | 'phase_change'
  | 'signal_detected'
  | 'custom';

/** حالة التنبيه */
export type AlertStatus = 'active' | 'paused' | 'expired';

/** التنبيه */
export interface Alert {
  id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** معرف المنشئ */
  created_by: string;
  /** اسم التنبيه */
  name: string;
  /** نوع التنبيه */
  type: AlertType;
  /** شروط التنبيه */
  conditions: Record<string, unknown>;
  /** معرف الحي (اختياري) */
  neighborhood_id: string | null;
  /** الحالة */
  status: AlertStatus;
  created_at: string;
  updated_at: string;
}

/** حدث تنبيه — عند تفعيل التنبيه */
export interface AlertEvent {
  id: string;
  /** معرف التنبيه */
  alert_id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** البيانات المرفقة */
  data: Record<string, unknown>;
  /** هل تمت القراءة */
  is_read: boolean;
  triggered_at: string;
}

// --- الرؤى المولدة ---

/** نوع الرؤية */
export type InsightType =
  | 'executive_summary'
  | 'investment_memo'
  | 'neighborhood_diagnosis'
  | 'pricing_narrative'
  | 'feasibility_summary';

/** حالة الرؤية */
export type InsightStatus = 'draft' | 'published' | 'archived';

/** رؤية مولدة بالذكاء الاصطناعي */
export interface GeneratedInsight {
  id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** معرف المنشئ */
  created_by: string | null;
  /** نوع الرؤية */
  type: InsightType;
  /** العنوان */
  title: string;
  /** العنوان بالعربية */
  title_ar: string | null;
  /** المحتوى */
  content: string;
  /** المحتوى بالعربية */
  content_ar: string | null;
  /** بيانات مهيكلة مرفقة */
  data: Record<string, unknown> | null;
  /** معرف الحي (اختياري) */
  neighborhood_id: string | null;
  /** الحالة */
  status: InsightStatus;
  created_at: string;
}

// --- التقارير ---

/** نوع التقرير */
export type ReportType =
  | 'market_overview'
  | 'neighborhood_analysis'
  | 'investment_opportunity'
  | 'comparative'
  | 'custom';

/** حالة التقرير */
export type ReportStatus = 'draft' | 'in_progress' | 'completed' | 'published' | 'archived';

/** التقرير */
export interface Report {
  id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** معرف المنشئ */
  created_by: string;
  /** عنوان التقرير */
  title: string;
  /** عنوان التقرير بالعربية */
  title_ar: string | null;
  /** وصف التقرير */
  description: string | null;
  /** نوع التقرير */
  type: ReportType;
  /** الحالة */
  status: ReportStatus;
  /** معرف الحي (اختياري) */
  neighborhood_id: string | null;
  /** معرف ملف العلامة التجارية */
  branding_profile_id: string | null;
  /** صورة الغلاف */
  cover_image_url: string | null;
  /** بيانات وصفية اضافية */
  metadata: Record<string, unknown> | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

/** قسم من التقرير */
export interface ReportSection {
  id: string;
  /** معرف التقرير */
  report_id: string;
  /** عنوان القسم */
  title: string;
  /** المحتوى */
  content: string;
  /** ترتيب العرض */
  sort_order: number;
  /** نوع القسم */
  section_type: string;
  /** بيانات اضافية (رسوم بيانية، جداول) */
  data: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

// --- مذكرات الاستثمار ---

/** حالة المذكرة */
export type MemoStatus = 'draft' | 'in_review' | 'approved' | 'rejected' | 'published' | 'archived';

/** نوع المذكرة */
export type MemoType = 'acquisition' | 'development' | 'disposition' | 'general';

/** مذكرة استثمارية */
export interface InvestmentMemo {
  id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** معرف المنشئ */
  created_by: string;
  /** عنوان المذكرة */
  title: string;
  /** محتوى المذكرة */
  content: string;
  /** نوع المذكرة */
  type: MemoType;
  /** الحالة */
  status: MemoStatus;
  /** معرف الحي */
  neighborhood_id: string | null;
  /** معرف نوع العقار */
  property_type_id: string | null;
  /** التوصية */
  recommendation: string | null;
  /** مستوى المخاطر */
  risk_level: string | null;
  /** العائد المتوقع */
  expected_roi: number | null;
  /** مبلغ الاستثمار */
  investment_amount: number | null;
  /** بيانات التحليل المالي */
  financial_data: Record<string, unknown> | null;
  /** بيانات وصفية */
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

// --- تقييمات الاستحواذ ---

/** تقييم ارض / استحواذ */
export interface LandAssessment {
  id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** معرف المنشئ */
  created_by: string;
  /** عنوان التقييم */
  title: string;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف نوع العقار */
  property_type_id: string | null;
  /** المساحة بالمتر المربع */
  area_sqm: number;
  /** السعر المطلوب */
  asking_price: number | null;
  /** وصف الموقع */
  location_description: string | null;
  /** نوع التنظيم العمراني */
  zoning_type: string | null;
  /** بيانات المدخلات */
  input_data: Record<string, unknown>;
  /** نتائج التقييم */
  output_data: Record<string, unknown> | null;
  /** درجة الجدوى */
  feasibility_score: number | null;
  /** الحالة */
  status: 'pending' | 'completed' | 'failed';
  created_at: string;
  updated_at: string;
}

// --- محاكاة السيناريوهات ---

/** محاكاة سيناريو */
export interface ScenarioSimulation {
  id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** معرف المنشئ */
  created_by: string;
  /** عنوان السيناريو */
  title: string;
  /** معرف الحي */
  neighborhood_id: string | null;
  /** معرف نوع العقار */
  property_type_id: string | null;
  /** نوع السيناريو */
  scenario_type: string | null;
  /** بيانات السيناريو المدخلة */
  scenario_params: Record<string, unknown>;
  /** نتائج المحاكاة */
  results: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

// --- بصمة DNA الحي ---

/** بصمة DNA الحي — تحليل شامل للمنطقة */
export interface NeighborhoodDnaProfile {
  id: string;
  /** معرف الحي */
  neighborhood_id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** التركيبة السكانية */
  demographics: Record<string, unknown> | null;
  /** البنية التحتية */
  infrastructure: Record<string, unknown> | null;
  /** طابع السوق — jsonb */
  market_character: Record<string, unknown> | null;
  /** عوامل المخاطر — jsonb (مصفوفة نصية) */
  risk_factors: string[] | null;
  /** محركات النمو — jsonb (مصفوفة نصية) */
  growth_drivers: string[] | null;
  /** نمط المعيشة */
  lifestyle: Record<string, unknown> | null;
  /** التوقعات المستقبلية */
  outlook: Record<string, unknown> | null;
  /** ملخص عام بالعربية */
  summary: string | null;
  /** نقاط القوة */
  strengths: string[] | null;
  /** نقاط الضعف */
  weaknesses: string[] | null;
  calculated_at: string;
}

// ============================================================================
// 5.5 البنية التكميلية — Supporting Structures
// ============================================================================

/** ملف العلامة التجارية للتقارير */
export interface ReportBrandingProfile {
  id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** اسم الملف */
  name: string;
  /** رابط الشعار */
  logo_url: string | null;
  /** اللون الاساسي */
  primary_color: string | null;
  /** اللون الثانوي */
  secondary_color: string | null;
  /** اسم الخط */
  font_family: string | null;
  /** نص تذييل الصفحة */
  footer_text: string | null;
  created_at: string;
  updated_at: string;
}

/** رابط تقرير مشترك */
export interface SharedReportLink {
  id: string;
  /** معرف التقرير */
  report_id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** الرمز الفريد للرابط */
  token: string;
  /** هل الرابط نشط */
  is_active: boolean;
  /** تاريخ انتهاء الصلاحية */
  expires_at: string | null;
  /** عدد المشاهدات */
  view_count: number;
  created_at: string;
}

// ============================================================================
// 5.6 الاستيراد — Dataset Imports
// ============================================================================

/** حالة الاستيراد */
export type ImportStatusType =
  | 'pending'
  | 'validating'
  | 'mapping'
  | 'importing'
  | 'completed'
  | 'failed'
  | 'rolled_back';

/** مستوى سجل الاستيراد */
export type ImportLogLevel = 'info' | 'warn' | 'error';

/** استيراد مجموعة بيانات */
export interface DatasetImport {
  id: string;
  /** معرف المنظمة */
  organization_id: string;
  /** معرف الرافع */
  uploaded_by: string;
  /** اسم الملف */
  file_name: string;
  /** مسار الملف في التخزين */
  file_path: string;
  /** حجم الملف بالبايت */
  file_size: number;
  /** عدد الصفوف */
  row_count: number | null;
  /** حالة الاستيراد */
  status: ImportStatusType;
  /** ربط الاعمدة */
  column_mappings: Record<string, unknown> | null;
  /** اخطاء التحقق */
  validation_errors: Record<string, unknown>[] | null;
  /** عدد الصفوف المستوردة بنجاح */
  imported_rows: number;
  /** عدد الصفوف الفاشلة */
  failed_rows: number;
  /** عدد الصفوف المكررة */
  duplicate_rows: number;
  /** مفتاح منع التكرار — فريد */
  idempotency_key: string | null;
  /** الجدول المستهدف */
  target_table: string | null;
  /** اعدادات الاستيراد — jsonb default '{}' */
  settings: Record<string, unknown>;
  /** اخر دفعة تمت معالجتها بنجاح — للاستئناف */
  last_successful_batch: number;
  /** وقت بدء الاستيراد */
  started_at: string | null;
  /** وقت اكتمال الاستيراد */
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

/** سجل عملية الاستيراد */
export interface ImportLog {
  id: string;
  /** معرف الاستيراد */
  import_id: string;
  /** مستوى السجل */
  level: ImportLogLevel;
  /** الرسالة */
  message: string;
  /** رقم الصف (اختياري) */
  row_number: number | null;
  /** تفاصيل اضافية — jsonb */
  details: Record<string, unknown> | null;
  created_at: string;
}

// ============================================================================
// 5.7 سجل التدقيق — Audit Log
// ============================================================================

/** سجل التدقيق — يسجل الاحداث الحساسة للمنصة */
export interface AuditLog {
  id: string;
  /** معرف المنظمة */
  organization_id: string | null;
  /** معرف المستخدم الذي تسبب في الحدث */
  user_id: string | null;
  /** نوع الحدث */
  event_type: string;
  /** بيانات الحدث — jsonb */
  event_data: Record<string, unknown>;
  /** عنوان IP المصدر */
  ip_address: string | null;
  /** سلسلة وكيل المستخدم */
  user_agent: string | null;
  created_at: string;
}

// ============================================================================
// انواع مساعدة مع العلاقات — Enriched / Joined Types
// ============================================================================

/** حي مع بيانات المنطقة والمدينة */
export interface NeighborhoodWithRelations extends Neighborhood {
  district: District;
  city: City;
}

/** حي مع الدرجات والمرحلة */
export interface NeighborhoodWithScores extends NeighborhoodWithRelations {
  area_score: AreaScore | null;
  market_phase: AreaMarketPhase | null;
}

/** تقرير مع الاقسام */
export interface ReportWithSections extends Report {
  sections: ReportSection[];
}

/** قائمة متابعة مع العناصر */
export interface WatchlistWithItems extends Watchlist {
  items: (WatchlistItem & {
    neighborhood: Neighborhood;
  })[];
}

/** تنبيه مع الاحداث */
export interface AlertWithEvents extends Alert {
  events: AlertEvent[];
  unread_count: number;
}

/** استيراد مع السجلات */
export interface DatasetImportWithLogs extends DatasetImport {
  logs: ImportLog[];
}

// ============================================================================
// JSONB Serialization Helpers
// ============================================================================

/**
 * Supabase JSONB column input shape. Interfaces in TypeScript are not
 * assignable to `Record<string, unknown>` even when every field is JSON-safe
 * (because interfaces have no index signature). Use `toJsonb(...)` to pass a
 * typed domain object into an `.insert()/.update()` JSONB column.
 *
 * SUPABASE-SHAPE: the cast is genuinely unavoidable — we're crossing from a
 * strongly-typed domain model to the generic shape supabase-js expects for
 * JSONB columns.
 */
export type JsonbInput = Record<string, unknown>

/**
 * Cast a typed domain value to the `Record<string, unknown>` shape that
 * supabase-js expects for JSONB column writes. Use only for values that are
 * structurally valid JSON (plain objects/arrays of primitives).
 */
export function toJsonb<T extends object>(value: T): JsonbInput {
  return value as unknown as JsonbInput
}

/**
 * Array variant of `toJsonb` for JSONB columns typed as `Record<string, unknown>[]`.
 */
export function toJsonbArray<T extends object>(value: readonly T[]): JsonbInput[] {
  return value as unknown as JsonbInput[]
}

/**
 * Read back a JSONB column value and narrow it to a typed domain shape.
 * Prefer this (paired with a runtime check if the caller needs one) over
 * inline `as unknown as T` at call sites.
 */
export function fromJsonb<T>(value: unknown): T {
  return value as T
}
