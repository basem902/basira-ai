import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Building2,
  Palette,
  Users,
  Bell,
  Shield,
  User as UserIcon,
  Mail,
  Key,
  AlertCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/services/auth.service";
import { requestPasswordChangeAction } from "@/app/auth/actions";
import { SearchParamsToast } from "@/components/notifications/search-params-toast";
import {
  MemberManagement,
  type MemberRow,
} from "@/components/settings/member-management";
import type { OrgMemberRole, Profile, UserRole } from "@/types/database";

export const dynamic = "force-dynamic";

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "مدير النظام",
  analyst: "محلل",
  investor: "مستثمر",
  developer_client: "مطوّر عقاري",
  advisory_client: "عميل استشاري",
};

export default async function SettingsPage() {
  let fatalError = false;
  let profile: Profile | null = null;
  let currentUserId: string | null = null;
  let email: string | null = null;
  let orgId: string | null = null;
  let orgName: string | null = null;
  let orgNameAr: string | null = null;
  let orgPlan: string | null = null;
  let memberCount = 0;
  let memberRole: OrgMemberRole | null = null;
  let members: MemberRow[] = [];

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Unauthenticated");

    currentUserId = user.id;
    email = user.email ?? null;

    const { data: profileRow, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url, role, email, preferred_language, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) throw profileError;
    if (!profileRow) throw new Error("Profile not found");
    profile = profileRow as Profile;

    const orgContext = await getOrgContext(user.id);
    if (orgContext) {
      orgId = orgContext.organization_id;
      orgName = orgContext.organization_name;
      orgNameAr = orgContext.organization_name_ar;
      orgPlan = orgContext.plan;
      memberRole = orgContext.member_role;

      // Fetch full member list with profile joins for the management section.
      type RawMemberRow = {
        id: string;
        user_id: string;
        role: OrgMemberRole;
        created_at: string | null;
        profile:
          | {
              id: string;
              email: string | null;
              full_name: string | null;
              avatar_url: string | null;
            }
          | {
              id: string;
              email: string | null;
              full_name: string | null;
              avatar_url: string | null;
            }[]
          | null;
      };

      const { data: memberRows } = await supabase
        .from("organization_members")
        .select(
          "id, user_id, role, created_at, profile:profiles!inner(id, email, full_name, avatar_url)",
        )
        .eq("organization_id", orgId)
        .order("created_at", { ascending: true });

      const rows = (memberRows ?? []) as RawMemberRow[];
      members = rows.map((row) => {
        const p = Array.isArray(row.profile) ? row.profile[0] ?? null : row.profile;
        return {
          id: row.id,
          userId: row.user_id,
          role: row.role,
          email: p?.email ?? null,
          fullName: p?.full_name ?? null,
          avatarUrl: p?.avatar_url ?? null,
          createdAt: row.created_at,
        } satisfies MemberRow;
      });
      memberCount = members.length;
    }
  } catch (err) {
    console.error("Settings page load failed:", err);
    fatalError = true;
  }

  if (fatalError || !profile) {
    return (
      <div className="flex flex-col gap-6 pb-10 h-full">
        <PageHeader
          title="إعدادات المنصة"
          description="تكوين الإعدادات الخاصة ببيئة شركتك، وإدارة فرق ومجموعات العمل وتراخيص الوصول."
        />
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>حدث خطأ أثناء تحميل الإعدادات</span>
        </div>
      </div>
    );
  }

  const roleLabel = ROLE_LABELS[profile.role] ?? profile.role;
  const displayName = profile.full_name ?? "بدون اسم";
  const orgDisplay = orgNameAr ?? orgName ?? "—";
  const canManageMembers =
    memberRole === "owner" || memberRole === "admin";

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <Suspense fallback={null}>
        <SearchParamsToast
          successMessages={{
            "reset-sent":
              "تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني",
            "member-removed": "تمت إزالة العضو بنجاح",
            "role-changed": "تم تحديث دور العضو بنجاح",
          }}
          errorMessages={{
            "reset-failed": "تعذّر إرسال رابط إعادة تعيين كلمة المرور",
          }}
        />
      </Suspense>

      <PageHeader
        title="إعدادات المنصة"
        description="تكوين الإعدادات الخاصة ببيئة شركتك، وإدارة فرق ومجموعات العمل وتراخيص الوصول."
      />

      {/* الحساب */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h3 className="font-semibold text-lg flex items-center gap-2 mb-6">
          <UserIcon className="h-5 w-5 text-primary" />
          الحساب
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 max-w-2xl">
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <UserIcon className="h-3.5 w-3.5 text-muted-foreground" /> الاسم الكامل
            </label>
            <Input defaultValue={displayName} disabled />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-muted-foreground" /> البريد الإلكتروني
            </label>
            <Input defaultValue={email ?? ""} disabled className="dir-ltr text-left" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-muted-foreground" /> الدور
            </label>
            <Input defaultValue={roleLabel} disabled />
          </div>
          <div className="space-y-2 flex flex-col justify-end">
            <a
              href="/profile"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              تحرير الملف الشخصي
            </a>
          </div>
        </div>
      </div>

      {/* المنظمة */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h3 className="font-semibold text-lg flex items-center gap-2 mb-6">
          <Building2 className="h-5 w-5 text-primary" />
          معلومات المنظمة
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 max-w-2xl">
          <div className="space-y-2">
            <label className="text-sm font-medium">اسم المنظمة</label>
            <Input defaultValue={orgDisplay} disabled />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">المعرّف</label>
            <Input
              defaultValue={orgId ?? "—"}
              disabled
              className="dir-ltr text-left"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">عدد الأعضاء</label>
            <Input defaultValue={String(memberCount)} disabled />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">الخطة</label>
            <div className="flex items-center gap-2 h-10">
              <Badge className="bg-primary/10 text-primary uppercase">
                {orgPlan ?? "—"}
              </Badge>
              <a
                href="/pricing"
                className={buttonVariants({
                  variant: "link",
                  size: "sm",
                  className: "text-primary p-0 h-auto",
                })}
              >
                ترقية
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* المظهر */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h3 className="font-semibold text-lg flex items-center gap-2 mb-6">
          <Palette className="h-5 w-5 text-primary" />
          المظهر
        </h3>
        <p className="text-sm text-muted-foreground max-w-2xl">
          يمكنك تبديل المظهر بين الوضع الفاتح والداكن من زر التبديل في الشريط العلوي.
        </p>
      </div>

      {/* التنبيهات */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h3 className="font-semibold text-lg flex items-center gap-2 mb-6">
          <Bell className="h-5 w-5 text-primary" />
          إعدادات التنبيهات
        </h3>
        {/* TODO(settings): wire notifications preferences to DB */}
        <div className="space-y-4 max-w-2xl">
          {["تنبيهات البريد الإلكتروني", "تنبيهات المتصفح", "ملخص أسبوعي تلقائي"].map(
            (item, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-lg border bg-muted/20"
              >
                <span className="text-sm font-medium">{item}</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    defaultChecked={i < 2}
                    className="sr-only peer"
                    disabled
                  />
                  <div className="w-9 h-5 bg-muted rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white dark:after:bg-slate-200 after:rounded-full after:h-4 after:w-4 after:transition-all"></div>
                </label>
              </div>
            ),
          )}
        </div>
      </div>

      {/* الأمان */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h3 className="font-semibold text-lg flex items-center gap-2 mb-6">
          <Shield className="h-5 w-5 text-primary" />
          الأمان
        </h3>
        <div className="space-y-4 max-w-2xl">
          <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/20">
            <div className="flex items-center gap-3">
              <Key className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">تغيير كلمة المرور</p>
                <p className="text-xs text-muted-foreground">
                  سيُرسل رابط إعادة تعيين كلمة المرور إلى بريدك المسجل
                </p>
              </div>
            </div>
            <form action={requestPasswordChangeAction}>
              <Button type="submit" variant="outline" size="sm">
                إرسال الرابط
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* الأعضاء */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex items-start justify-between mb-6 gap-2">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            أعضاء المنظمة
          </h3>
          <Badge variant="secondary" className="bg-muted text-muted-foreground">
            {memberCount} عضو
          </Badge>
        </div>
        <div className="space-y-3 max-w-3xl">
          {currentUserId && orgId ? (
            <MemberManagement
              members={members}
              canManage={canManageMembers}
              currentUserId={currentUserId}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              لم يتم تحميل الأعضاء.
            </p>
          )}
          {!canManageMembers && (
            <p className="text-xs text-muted-foreground">
              تحتاج صلاحيات مدير أو مالك لتغيير الأدوار أو إزالة الأعضاء.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
