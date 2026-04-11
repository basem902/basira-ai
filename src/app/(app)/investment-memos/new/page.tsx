import { redirect } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { MemoCreateForm } from "@/components/memos/memo-create-form";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/services/auth.service";

export const dynamic = "force-dynamic";

interface Option {
  id: string;
  label: string;
}

export default async function NewMemoPage() {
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

  // Lightweight picker data — fall back gracefully if the tables are empty
  // or not yet populated for this org.
  let neighborhoods: Option[] = [];
  let propertyTypes: Option[] = [];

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
    console.error("[investment-memos/new] neighborhoods failed:", err);
  }

  try {
    const { data } = await supabase
      .from("property_types")
      .select("id, name, name_ar")
      .order("name_ar", { ascending: true })
      .limit(100);
    propertyTypes = (data ?? []).map((p) => ({
      id: p.id as string,
      label:
        (p.name_ar as string | null) ?? (p.name as string) ?? "نوع بدون اسم",
    }));
  } catch (err) {
    console.error("[investment-memos/new] property_types failed:", err);
  }

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <PageHeader
        title="صياغة مذكرة استثمارية جديدة"
        description="وثّق تحليل الفرصة، التوصية، والمخاطر لاتخاذ قرارات استثمار سريعة ومُوثّقة."
      />

      <div className="rounded-xl border bg-card p-6 shadow-sm max-w-3xl">
        <MemoCreateForm
          neighborhoods={neighborhoods}
          propertyTypes={propertyTypes}
        />
      </div>
    </div>
  );
}
