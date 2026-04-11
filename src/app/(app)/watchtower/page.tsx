import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Settings, ShieldAlert, Activity, Bell, BarChart3 } from "lucide-react";
import { WatchtowerSummary } from "@/components/watchtower/watchtower-summary";
import { AlertCard } from "@/components/watchtower/alert-card";
import { SignalList } from "@/components/watchtower/signal-list";
import {
  getAlerts,
  getAlertEvents,
  getWatchtowerSummary,
} from "@/services/watchtower.service";
import { getUser, getOrgContext } from "@/services/auth.service";

export const dynamic = "force-dynamic";

type SummaryData = Awaited<ReturnType<typeof getWatchtowerSummary>>;
type AlertsData = Awaited<ReturnType<typeof getAlerts>>;
type EventsData = Awaited<ReturnType<typeof getAlertEvents>>;

export default async function WatchtowerPage() {
  let summary: SummaryData | null = null;
  let alerts: AlertsData = [];
  let events: EventsData = [];
  let totalFailure = false;

  try {
    const user = await getUser();
    if (!user) {
      throw new Error("Unauthenticated");
    }
    const orgContext = await getOrgContext(user.id);
    if (!orgContext) {
      throw new Error("No organization context");
    }
    const orgId = orgContext.organization_id;

    const [summaryRes, alertsRes, eventsRes] = await Promise.allSettled([
      getWatchtowerSummary(orgId),
      getAlerts(orgId),
      getAlertEvents(orgId),
    ]);

    if (summaryRes.status === "fulfilled") {
      summary = summaryRes.value;
    } else {
      console.error("[watchtower/page] getWatchtowerSummary failed:", summaryRes.reason);
    }
    if (alertsRes.status === "fulfilled") {
      alerts = alertsRes.value;
    } else {
      console.error("[watchtower/page] getAlerts failed:", alertsRes.reason);
    }
    if (eventsRes.status === "fulfilled") {
      events = eventsRes.value;
    } else {
      console.error("[watchtower/page] getAlertEvents failed:", eventsRes.reason);
    }

    if (
      summaryRes.status === "rejected" &&
      alertsRes.status === "rejected" &&
      eventsRes.status === "rejected"
    ) {
      totalFailure = true;
    }
  } catch (err) {
    console.error("[watchtower/page] failed to load watchtower:", err);
    totalFailure = true;
  }

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <PageHeader
        title="برج المراقبة المستمر"
        description="تنبيهات واستنتاجات فورية من المحرك حول تغيرات الأسواق والفرص الاستثمارية المخفية."
      >
        <Button variant="outline" className="gap-2 bg-background hover:bg-muted">
          <Settings className="h-4 w-4" />
          إعداد التنبيهات
        </Button>
      </PageHeader>

      {totalFailure && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          حدث خطأ أثناء تحميل برج المراقبة
        </div>
      )}

      {!totalFailure && (
        <>
          {summary ? (
            <WatchtowerSummary summary={summary} />
          ) : (
            <EmptyState
              icon={BarChart3}
              title="لا يوجد ملخص متاح"
              description="لم نتمكن من تحميل ملخص برج المراقبة حالياً."
            />
          )}

          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-6">
              <div className="rounded-xl border bg-card p-6 shadow-sm">
                <h3 className="font-semibold text-lg flex items-center gap-2 mb-6">
                  <ShieldAlert className="h-5 w-5 text-primary" />
                  تغذية حية للإنذارات المحللة
                </h3>
                {alerts.length === 0 ? (
                  <EmptyState
                    icon={Bell}
                    title="لا توجد تنبيهات بعد"
                    description="ستظهر هنا التنبيهات والإنذارات التي يكتشفها المحرك تلقائياً من تغيرات السوق."
                  />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {alerts.map((alert) => (
                      <AlertCard key={alert.id} alert={alert} />
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border bg-card p-6 shadow-sm">
                <h3 className="font-semibold text-lg flex items-center gap-2 mb-6">
                  <Activity className="h-5 w-5 text-primary" />
                  أحداث التنبيهات الأخيرة
                </h3>
                {events.length === 0 ? (
                  <EmptyState
                    icon={Activity}
                    title="لا توجد أحداث بعد"
                    description="ستظهر هنا الأحداث الفورية التي تُطلقها قواعد المراقبة النشطة."
                  />
                ) : (
                  <SignalList signals={events} />
                )}
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-xl border bg-card p-6 shadow-sm h-full">
                <h3 className="font-semibold mb-6 text-lg">قواعد المراقبة النشطة</h3>
                {alerts.length === 0 ? (
                  <EmptyState
                    icon={ShieldAlert}
                    title="لا توجد قواعد نشطة"
                    description="أنشئ قاعدة مراقبة جديدة لتتلقى تنبيهات فورية عند حدوث تغيرات."
                  />
                ) : (
                  <div className="space-y-4">
                    {alerts.map((alert) => (
                      <AlertCard key={`rule-${alert.id}`} alert={alert} />
                    ))}
                  </div>
                )}
                <Button className="w-full mt-6" variant="secondary">
                  إضافة قاعدة جديدة
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
