import { notFound } from "next/navigation";

import { ReportCover } from "@/components/reports/report-cover";
import { ReportSection } from "@/components/reports/report-section";
import { REPORT_TYPE_LABELS } from "@/types/reports";
import { getSharedReport } from "@/services/reports.service";

export const dynamic = "force-dynamic";

// ============================================================================
// NOTE (PUBLIC ROUTE DEPENDENCY): This page is intended to be accessible
// WITHOUT authentication — it is the public viewer for shared reports.
//
// However the project-level `src/proxy.ts` does not currently include `/r/`
// in `PUBLIC_ROUTES`, which means unauthenticated visitors will be redirected
// to /login. The proxy file is owned by another agent and must not be
// modified here. To fully enable this viewer, a 1-line change is required
// in `src/proxy.ts`:
//
//   const PUBLIC_ROUTES = [
//     ...,
//     '/r',   // public shared-report viewer
//   ];
//
// TODO(follow-up): coordinate with the proxy/middleware agent to add `/r`
// to `PUBLIC_ROUTES`. Until then authenticated users can still use the
// link as a preview.
// ============================================================================

interface Props {
  params: Promise<{ token: string }>;
}

export default async function SharedReportPage({ params }: Props) {
  const { token } = await params;

  if (!token || typeof token !== "string" || token.length < 10) {
    notFound();
  }

  let view;
  try {
    view = await getSharedReport(token);
  } catch (err) {
    console.error("[r/[token]/page] getSharedReport failed:", err);
    notFound();
  }

  if (!view) {
    notFound();
  }

  const dateFormatter = new Intl.DateTimeFormat("ar", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const coverDate = view.published_at
    ? dateFormatter.format(new Date(view.published_at))
    : undefined;

  const typeLabel = REPORT_TYPE_LABELS[view.type] ?? view.type;

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10 md:py-16">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="rounded-full border px-3 py-1">{typeLabel}</span>
          <span>تقرير مُشارَك</span>
        </div>

        <ReportCover
          title={view.title}
          subtitle={view.description ?? undefined}
          date={coverDate}
          orgName={view.branding?.company_name_ar ?? undefined}
        />

        {view.sections.length > 0 ? (
          <div className="space-y-4">
            {view.sections.map((section, i) => (
              <ReportSection
                key={`${section.section_type}-${i}`}
                title={section.title}
                content={section.content}
                order={i + 1}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
            لا توجد أقسام منشورة في هذا التقرير بعد.
          </div>
        )}

        <footer className="mt-10 border-t pt-6 text-center text-xs text-muted-foreground">
          {view.branding?.footer_text ? (
            <p>{view.branding.footer_text}</p>
          ) : (
            <p>تم إنشاء هذا التقرير عبر منصة بصيرة</p>
          )}
        </footer>
      </div>
    </div>
  );
}
