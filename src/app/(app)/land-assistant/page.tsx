import { revalidatePath } from "next/cache";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { LandForm } from "@/components/land/land-form";
import { MapPin, Clock, FileSearch } from "lucide-react";
import {
  getLandAssessments,
  calculateFeasibility,
  createLandAssessment,
} from "@/services/land.service";
import { getUser, getOrgContext } from "@/services/auth.service";
import type { LandAssessment } from "@/types/database";
import type {
  LandAssessmentInput,
  LandAssessmentOutput,
} from "@/types/reports";

export const dynamic = "force-dynamic";

export default async function LandAssistantPage() {
  let assessments: LandAssessment[] = [];
  let loadError = false;
  let orgId: string | null = null;
  let userId: string | null = null;

  try {
    const user = await getUser();
    if (!user) throw new Error("Unauthenticated");
    const orgContext = await getOrgContext(user.id);
    if (!orgContext) throw new Error("No organization context");
    orgId = orgContext.organization_id;
    userId = user.id;
    assessments = await getLandAssessments(orgId);
  } catch (err) {
    console.error("[land-assistant/page] failed to load assessments:", err);
    loadError = true;
  }

  async function runFeasibility(
    formData: FormData
  ): Promise<
    | { ok: true; result: LandAssessmentOutput }
    | { ok: false; error: string }
  > {
    "use server";

    try {
      const user = await getUser();
      if (!user) throw new Error("Unauthenticated");
      const orgContext = await getOrgContext(user.id);
      if (!orgContext) throw new Error("No organization context");

      const title = String(formData.get("title") ?? "").trim();
      const neighborhood_id = String(
        formData.get("neighborhood_id") ?? ""
      ).trim();
      const area_sqm = Number(formData.get("area_sqm") ?? 0);

      if (!title || !neighborhood_id || !area_sqm || area_sqm <= 0) {
        return { ok: false, error: "حدث خطأ أثناء حساب التقييم" };
      }

      const askingPriceRaw = formData.get("asking_price");
      const buildingRatioRaw = formData.get("building_ratio");
      const maxFloorsRaw = formData.get("max_floors");
      const constructionCostRaw = formData.get("construction_cost_per_sqm");
      const proposedUse = String(formData.get("proposed_use") ?? "").trim();

      const input: LandAssessmentInput = {
        title,
        neighborhood_id,
        area_sqm,
        asking_price:
          askingPriceRaw && String(askingPriceRaw).length > 0
            ? Number(askingPriceRaw)
            : undefined,
        proposed_use: proposedUse || undefined,
        construction_cost_per_sqm:
          constructionCostRaw && String(constructionCostRaw).length > 0
            ? Number(constructionCostRaw)
            : undefined,
        building_ratio:
          buildingRatioRaw && String(buildingRatioRaw).length > 0
            ? Number(buildingRatioRaw)
            : undefined,
        max_floors:
          maxFloorsRaw && String(maxFloorsRaw).length > 0
            ? Number(maxFloorsRaw)
            : undefined,
      };

      const result = await calculateFeasibility(
        input,
        orgContext.organization_id
      );

      try {
        await createLandAssessment(
          orgContext.organization_id,
          user.id,
          input
        );
      } catch (persistErr) {
        console.error(
          "[land-assistant/page] createLandAssessment failed:",
          persistErr
        );
      }

      revalidatePath("/land-assistant");
      return { ok: true, result };
    } catch (err) {
      console.error("[land-assistant/page] runFeasibility failed:", err);
      return { ok: false, error: "حدث خطأ أثناء حساب التقييم" };
    }
  }

  // suppress unused (orgId/userId captured for closure validation above)
  void orgId;
  void userId;

  const formatDate = (value: string | null | undefined) => {
    if (!value) return "";
    try {
      return new Date(value).toLocaleDateString("ar-SA");
    } catch {
      return "";
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <PageHeader
        title="مساعد الاستحواذ العقاري"
        description="قيم فرص وتكاليف الأراضي الرابحة وشبه المطورة لتوجيه التطوير العقاري الاستراتيجي (محاكي جدة المبدئي)."
      />

      {loadError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          حدث خطأ أثناء حساب التقييم
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <LandForm action={runFeasibility} />

        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-6 shadow-sm">
            <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
              <Clock className="h-5 w-5 text-primary" />
              تقييمات حديثة
            </h3>
            {assessments.length === 0 ? (
              <EmptyState
                icon={FileSearch}
                title="لا توجد تقييمات بعد"
                description="ابدأ بإجراء تقييم جدوى لأول أرض لك لتظهر في هذه القائمة."
              />
            ) : (
              <ul className="space-y-3">
                {assessments.slice(0, 10).map((a) => (
                  <li
                    key={a.id}
                    className="p-4 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2 min-w-0">
                        <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium truncate">{a.title}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {a.area_sqm.toLocaleString("en-US")} م² ·{" "}
                            {formatDate(a.created_at)}
                          </p>
                        </div>
                      </div>
                      {a.feasibility_score !== null && (
                        <span className="text-sm font-bold shrink-0">
                          {a.feasibility_score}/100
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
