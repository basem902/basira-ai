import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { ReportCard } from "@/components/reports/report-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Plus, SlidersHorizontal, FileText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getReports } from "@/services/reports.service";
import type { Report } from "@/types/database";

export default async function ReportsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let reports: Report[] = [];
  let errorMessage: string | null = null;
  let organizationId: string | null = null;

  if (user) {
    const { data: membership } = await supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();
    organizationId = membership?.organization_id ?? null;
  }

  if (organizationId) {
    try {
      const result = await getReports(organizationId);
      reports = result.data;
    } catch (err) {
      console.error("[reports/page] getReports failed:", err);
      errorMessage = "حدث خطأ أثناء تحميل التقارير";
    }
  }

  const dateFormatter = new Intl.DateTimeFormat("ar", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex flex-col gap-6 h-full pb-10">
      <PageHeader
        title="التقارير التحليلية"
        description="إدارة التقارير المعمقة الخاصة بك والمنشأة عبر الذكاء الاصطناعي لمشاركتها مع عملائك وشركائك."
      >
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2">
            <SlidersHorizontal className="h-4 w-4" />
            فلترة
          </Button>
          <Link
            href="/reports/new"
            className={buttonVariants({ className: "gap-2" })}
          >
            <Plus className="h-4 w-4" />
            إنشاء تقرير جديد
          </Link>
        </div>
      </PageHeader>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 text-destructive px-4 py-3 text-sm"
        >
          {errorMessage}
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="لا توجد تقارير بعد"
          description="أنشئ تقريرك التحليلي الأول لتوثيق ومشاركة رؤى السوق مع عملائك وشركائك."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {reports.map((report) => (
            <ReportCard
              key={report.id}
              id={report.id}
              title={report.title_ar ?? report.title}
              type={report.type}
              status={report.status}
              createdAt={dateFormatter.format(new Date(report.created_at))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
