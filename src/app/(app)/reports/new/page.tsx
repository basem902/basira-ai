import { redirect } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { ReportCreateForm } from "@/components/reports/report-create-form";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/services/auth.service";

export const dynamic = "force-dynamic";

interface NeighborhoodOption {
  id: string;
  label: string;
}

export default async function NewReportPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const orgContext = await getOrgContext(user.id);
  if (!orgContext?.organization_id) {
    redirect("/onboarding");
  }

  // Fetch a small list of neighborhoods for the optional selector.
  // We intentionally keep this lightweight (no joins) because this is only
  // a convenience picker — the form also accepts a null neighborhood.
  let neighborhoods: NeighborhoodOption[] = [];
  try {
    const { data } = await supabase
      .from("neighborhoods")
      .select("id, name, name_ar")
      .order("name_ar", { ascending: true })
      .limit(200);

    neighborhoods = (data ?? []).map((n) => ({
      id: n.id as string,
      label: (n.name_ar as string | null) ?? (n.name as string) ?? "حي بدون اسم",
    }));
  } catch (err) {
    console.error("[reports/new] failed to load neighborhoods:", err);
    neighborhoods = [];
  }

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <PageHeader
        title="إنشاء تقرير جديد"
        description="أدخل معلومات التقرير الأساسية ثم ابدأ في إضافة الأقسام والتحليلات."
      />

      <div className="rounded-xl border bg-card p-6 shadow-sm max-w-2xl">
        <ReportCreateForm neighborhoods={neighborhoods} />
      </div>
    </div>
  );
}
