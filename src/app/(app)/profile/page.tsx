import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  User,
  Mail,
  Building2,
  Shield,
  Save,
  Key,
  Image as ImageIcon,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/services/auth.service";
import { updateProfileAction } from "@/app/auth/actions";
import type { Profile, UserRole } from "@/types/database";
import { SearchParamsToast } from "@/components/notifications/search-params-toast";

export const dynamic = "force-dynamic";

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "مدير النظام",
  analyst: "محلل",
  investor: "مستثمر",
  developer_client: "مطوّر عقاري",
  advisory_client: "عميل استشاري",
};

type ProfileSearchParams = {
  error?: string;
  success?: string;
};

export default async function ProfilePage({
  searchParams,
}: {
  searchParams?: Promise<ProfileSearchParams>;
}) {
  const params = (await searchParams) ?? {};

  let fatalError = false;
  let profile: Profile | null = null;
  let email: string | null = null;
  let organizationName: string | null = null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Unauthenticated");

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
    organizationName =
      orgContext?.organization_name_ar ??
      orgContext?.organization_name ??
      null;
  } catch (err) {
    console.error("Profile page load failed:", err);
    fatalError = true;
  }

  if (fatalError || !profile) {
    return (
      <div className="flex flex-col gap-6 pb-10 h-full">
        <PageHeader
          title="الملف الشخصي"
          description="بيانات المشترك وسجل الأنشطة وإعدادات التخصيص الفردي."
        />
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>حدث خطأ أثناء تحميل الملف الشخصي</span>
        </div>
      </div>
    );
  }

  const displayName = profile.full_name ?? "بدون اسم";
  const initial = (displayName.trim()[0] ?? "ب").toUpperCase();
  const roleLabel = ROLE_LABELS[profile.role] ?? profile.role;

  const errorMessage =
    params.error === "invalid-name"
      ? "الاسم الكامل مطلوب"
      : params.error === "update-failed"
        ? "تعذّر حفظ التعديلات، يرجى المحاولة مرة أخرى"
        : null;

  const successMessage =
    params.success === "profile-updated" ? "تم حفظ التعديلات بنجاح" : null;

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <Suspense fallback={null}>
        <SearchParamsToast
          successMessages={{
            "profile-updated": "تم تحديث الملف الشخصي",
          }}
          errorMessages={{
            "invalid-name": "الاسم مطلوب",
            "update-failed": "فشل تحديث الملف الشخصي",
            "session-expired": "انتهت الجلسة، يرجى تسجيل الدخول مجدداً",
          }}
        />
      </Suspense>
      <PageHeader
        title="الملف الشخصي"
        description="بيانات المشترك وسجل الأنشطة وإعدادات التخصيص الفردي."
      />

      {errorMessage && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <form action={updateProfileAction} className="flex flex-col gap-6">
        {/* البيانات الشخصية */}
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-start gap-6 mb-6">
            <div className="relative">
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar_url}
                  alt={displayName}
                  className="h-20 w-20 rounded-2xl object-cover border"
                />
              ) : (
                <div className="h-20 w-20 rounded-2xl bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">
                  {initial}
                </div>
              )}
            </div>
            <div>
              <h3 className="font-bold text-xl">{displayName}</h3>
              <p className="text-sm text-muted-foreground dir-ltr text-left">
                {email ?? "—"}
              </p>
              <div className="flex gap-2 mt-2 flex-wrap">
                <Badge className="bg-primary/10 text-primary">{roleLabel}</Badge>
                {organizationName && (
                  <Badge variant="outline">{organizationName}</Badge>
                )}
              </div>
            </div>
          </div>

          <Separator className="my-6" />

          <div className="grid gap-4 sm:grid-cols-2 max-w-2xl">
            <div className="space-y-2">
              <label
                htmlFor="full_name"
                className="text-sm font-medium flex items-center gap-1.5"
              >
                <User className="h-3.5 w-3.5 text-muted-foreground" /> الاسم الكامل
              </label>
              <Input
                id="full_name"
                name="full_name"
                defaultValue={profile.full_name ?? ""}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" /> البريد الإلكتروني
              </label>
              <Input
                defaultValue={email ?? ""}
                className="dir-ltr text-left"
                disabled
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <label
                htmlFor="avatar_url"
                className="text-sm font-medium flex items-center gap-1.5"
              >
                <ImageIcon className="h-3.5 w-3.5 text-muted-foreground" /> رابط الصورة الشخصية
              </label>
              <Input
                id="avatar_url"
                name="avatar_url"
                defaultValue={profile.avatar_url ?? ""}
                placeholder="https://..."
                className="dir-ltr text-left"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-muted-foreground" /> الدور
              </label>
              <Input defaultValue={roleLabel} disabled />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-muted-foreground" /> المنظمة
              </label>
              <Input defaultValue={organizationName ?? "—"} disabled />
            </div>
          </div>
        </div>

        {/* الأمان */}
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h3 className="font-semibold text-lg flex items-center gap-2 mb-6">
            <Shield className="h-5 w-5 text-primary" />
            الأمان والخصوصية
          </h3>
          <div className="space-y-4 max-w-2xl">
            <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/20">
              <div className="flex items-center gap-3">
                <Key className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">كلمة المرور</p>
                  <p className="text-xs text-muted-foreground">
                    لتغيير كلمة المرور توجّه إلى صفحة الإعدادات
                  </p>
                </div>
              </div>
              <a
                href="/settings"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                الإعدادات
              </a>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" className="gap-2">
            <Save className="h-4 w-4" /> حفظ التعديلات
          </Button>
        </div>
      </form>
    </div>
  );
}
