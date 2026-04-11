import { revalidatePath } from "next/cache";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ScenarioForm } from "@/components/simulator/scenario-form";
import { Activity, Clock, FileSearch } from "lucide-react";
import {
  getSimulations,
  createSimulation,
  runSimulation,
} from "@/services/simulator.service";
import { getUser, getOrgContext } from "@/services/auth.service";
import type { ScenarioSimulation } from "@/types/database";
import type {
  SimulationScenario,
  SimulationResult,
} from "@/types/reports";

export const dynamic = "force-dynamic";

export default async function ScenarioSimulatorPage() {
  let simulations: ScenarioSimulation[] = [];
  let loadError = false;

  try {
    const user = await getUser();
    if (!user) throw new Error("Unauthenticated");
    const orgContext = await getOrgContext(user.id);
    if (!orgContext) throw new Error("No organization context");
    simulations = await getSimulations(orgContext.organization_id);
  } catch (err) {
    console.error(
      "[scenario-simulator/page] failed to load simulations:",
      err
    );
    loadError = true;
  }

  async function runScenario(
    formData: FormData
  ): Promise<
    | { ok: true; result: SimulationResult }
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
      const period_months = Number(formData.get("period_months") ?? 12);

      if (!title || !neighborhood_id || !period_months || period_months <= 0) {
        return { ok: false, error: "حدث خطأ أثناء تشغيل المحاكاة" };
      }

      const numOrUndefined = (key: string): number | undefined => {
        const raw = formData.get(key);
        if (raw === null || String(raw).length === 0) return undefined;
        const n = Number(raw);
        return Number.isFinite(n) ? n : undefined;
      };

      const scenario: SimulationScenario = {
        type: "custom",
        title,
        neighborhood_id,
        parameters: {
          period_months,
          price_change_pct: numOrUndefined("price_change_pct"),
          demand_change_pct: numOrUndefined("demand_change_pct"),
          supply_change_pct: numOrUndefined("supply_change_pct"),
          interest_rate: numOrUndefined("interest_rate"),
        },
      };

      const created = await createSimulation(
        orgContext.organization_id,
        user.id,
        scenario
      );

      const result = await runSimulation(
        created.id,
        orgContext.organization_id,
        scenario
      );

      revalidatePath("/scenario-simulator");
      return { ok: true, result };
    } catch (err) {
      console.error("[scenario-simulator/page] runScenario failed:", err);
      return { ok: false, error: "حدث خطأ أثناء تشغيل المحاكاة" };
    }
  }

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
        title="محاكي السيناريوهات المستقبلية"
        description="أنشئ سيناريوهات مرنة (مثل تغيرات أسعار الفائدة، سياسات الإسكان، والمشاريع الكبرى في جدة) واستكشف تأثيرها على تسعير الأصول."
      />

      {loadError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          حدث خطأ أثناء تشغيل المحاكاة
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <ScenarioForm action={runScenario} />
        </div>

        <div className="lg:col-span-2">
          <div className="rounded-xl border bg-card p-6 shadow-sm">
            <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
              <Clock className="h-5 w-5 text-primary" />
              محاكاة حديثة
            </h3>
            {simulations.length === 0 ? (
              <EmptyState
                icon={FileSearch}
                title="لا توجد محاكاة بعد"
                description="شغل أول سيناريو محاكاة لتظهر نتائجك في هذه القائمة."
              />
            ) : (
              <ul className="space-y-3">
                {simulations.slice(0, 10).map((sim) => (
                  <li
                    key={sim.id}
                    className="p-4 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2 min-w-0">
                        <Activity className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium truncate">{sim.title}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDate(sim.created_at)}
                            {sim.results ? " · مكتملة" : " · قيد الإعداد"}
                          </p>
                        </div>
                      </div>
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
