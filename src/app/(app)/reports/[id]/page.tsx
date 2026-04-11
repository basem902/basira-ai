import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ReportCover } from "@/components/reports/report-cover";
import { ReportSection } from "@/components/reports/report-section";
import { ReportActionsToolbar } from "@/components/reports/report-actions-toolbar";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getReportById } from "@/services/reports.service";

interface ReportDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ReportDetailPage({ params }: ReportDetailPageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  const organizationId = membership?.organization_id ?? null;
  if (!organizationId) {
    notFound();
  }

  let report;
  try {
    report = await getReportById(id, organizationId);
  } catch (err) {
    console.error("[reports/[id]/page] getReportById failed:", err);
    notFound();
  }

  if (!report) {
    notFound();
  }

  const dateFormatter = new Intl.DateTimeFormat("ar", {
    year: "numeric",
    month: "long",
  });

  const coverDate = dateFormatter.format(
    new Date(report.published_at ?? report.updated_at ?? report.created_at)
  );

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <PageHeader title="تفاصيل التقرير">
        <div className="flex items-center gap-2">
          <ReportActionsToolbar reportId={report.id} />
          <Button size="sm" className="gap-2" disabled>
            <Download className="h-4 w-4" /> تصدير PDF
          </Button>
        </div>
      </PageHeader>

      <ReportCover
        title={report.title_ar ?? report.title}
        subtitle={report.description ?? undefined}
        date={coverDate}
        orgName={report.branding?.name ?? undefined}
      />

      <div className="space-y-4">
        {report.sections.map((section, i) => (
          <ReportSection
            key={section.id}
            title={section.title}
            content={section.content}
            order={i + 1}
          />
        ))}
      </div>
    </div>
  );
}
