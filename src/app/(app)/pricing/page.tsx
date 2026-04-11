import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Copy, MapPin, Calculator as CalcIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { PriceRangeCard } from "@/components/pricing/price-range-card";
import { PricingDrivers } from "@/components/pricing/pricing-drivers";
import { PricingComparables } from "@/components/pricing/pricing-comparables";
import { getUser, getOrgContext } from "@/services/auth.service";
import {
  getPriceRange,
  getPricingSignals,
  getComparablePricing,
} from "@/services/pricing.service";
import { getNeighborhoods } from "@/services/neighborhoods.service";
import type { PricingSignal } from "@/types/database";

export const dynamic = "force-dynamic";

type PriceRangeResult = Awaited<ReturnType<typeof getPriceRange>>;
type ComparablePricingResult = Awaited<ReturnType<typeof getComparablePricing>>;

interface PricingPageProps {
  searchParams: Promise<{
    neighborhoodId?: string;
    propertyTypeId?: string;
  }>;
}

export default async function PricingPage({ searchParams }: PricingPageProps) {
  const params = await searchParams;
  const propertyTypeId = params.propertyTypeId;

  let neighborhoodId = params.neighborhoodId;
  let neighborhoodOptions: Array<{ id: string; name_ar: string; name: string }> = [];
  let selectedNeighborhoodName: string | null = null;

  let priceRange: PriceRangeResult | null = null;
  let signals: PricingSignal[] = [];
  let comparables: ComparablePricingResult = [];

  let loadError = false;
  let totalFailure = false;

  try {
    const user = await getUser();
    if (!user) throw new Error("Unauthenticated");

    const orgContext = await getOrgContext(user.id);
    if (!orgContext) throw new Error("No organization context");

    const organizationId = orgContext.organization_id;

    // Load the neighborhood selector list (first page, enough for a dropdown)
    try {
      const listResult = await getNeighborhoods(organizationId, undefined, {
        page: 1,
        per_page: 50,
      });
      neighborhoodOptions = listResult.data.map((n) => ({
        id: n.id,
        name_ar: n.name_ar,
        name: n.name,
      }));
    } catch (err) {
      console.error("[pricing/page] failed to load neighborhoods list:", err);
    }

    // Auto-pick the first neighborhood if none was provided
    if (!neighborhoodId && neighborhoodOptions.length > 0) {
      neighborhoodId = neighborhoodOptions[0].id;
    }

    if (neighborhoodId) {
      const selected = neighborhoodOptions.find((n) => n.id === neighborhoodId);
      selectedNeighborhoodName = selected?.name_ar ?? null;

      // If the selected neighborhood is not part of the dropdown list, try to
      // resolve its name for display — but don't fail if it can't be resolved.
      const [rangeRes, signalsRes, comparablesRes] = await Promise.allSettled([
        getPriceRange(neighborhoodId, organizationId, propertyTypeId),
        getPricingSignals(neighborhoodId, organizationId),
        getComparablePricing(neighborhoodId, organizationId),
      ]);

      if (rangeRes.status === "fulfilled") {
        priceRange = rangeRes.value;
      } else {
        console.error("[pricing/page] getPriceRange failed:", rangeRes.reason);
      }

      if (signalsRes.status === "fulfilled") {
        signals = signalsRes.value;
      } else {
        console.error("[pricing/page] getPricingSignals failed:", signalsRes.reason);
      }

      if (comparablesRes.status === "fulfilled") {
        comparables = comparablesRes.value;
      } else {
        console.error(
          "[pricing/page] getComparablePricing failed:",
          comparablesRes.reason
        );
      }

      totalFailure =
        rangeRes.status === "rejected" &&
        signalsRes.status === "rejected" &&
        comparablesRes.status === "rejected";
    }
  } catch (err) {
    console.error("[pricing/page] failed to load pricing data:", err);
    loadError = true;
  }

  const showErrorBanner = loadError || totalFailure;

  return (
    <div className="flex flex-col gap-6 pb-10 h-full">
      <PageHeader
        title="مستشار التسعير الذكي"
        description="قيّم عقارك أو أرضك بدقة متناهية بناءً على محددات الذكاء الاصطناعي وملايين الصفقات المسجلة."
      >
        <Button variant="outline" className="gap-2 bg-background hover:bg-muted">
          <Copy className="h-4 w-4" />
          نسخ النتيجة
        </Button>
      </PageHeader>

      {showErrorBanner && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          حدث خطأ أثناء تحميل بيانات التسعير
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-12 mb-2">
        <div className="md:col-span-12 lg:col-span-9 rounded-xl border bg-card p-6 shadow-sm">
          <h3 className="font-semibold flex items-center gap-2 mb-6 text-lg">
            <MapPin className="h-5 w-5 text-primary" />
            محددات العقار المعني بالتسعير
            {selectedNeighborhoodName ? ` — ${selectedNeighborhoodName}` : ""}
          </h3>
          <form className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 pt-2 items-end">
            <div className="space-y-2 xl:col-span-2">
              <label className="text-sm font-medium">الحي</label>
              <select
                name="neighborhoodId"
                defaultValue={neighborhoodId ?? ""}
                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {neighborhoodOptions.length === 0 && (
                  <option value="">لا توجد أحياء متاحة</option>
                )}
                {neighborhoodOptions.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name_ar}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2 xl:col-span-1">
              <label className="text-sm font-medium">المساحة (م²)</label>
              <Input placeholder="300" defaultValue="300" className="dir-ltr text-right" type="number" />
            </div>
            <div className="space-y-2 xl:col-span-1">
              <label className="text-sm font-medium">طول الواجهة (م)</label>
              <Input placeholder="20" defaultValue="20" className="dir-ltr text-right" type="number" />
            </div>
            <div className="space-y-2 xl:col-span-1">
              <label className="text-sm font-medium whitespace-nowrap">عمر العقار (سنوات)</label>
              <Input placeholder="5" defaultValue="5" className="dir-ltr text-right" type="number" />
            </div>
            <div className="space-y-2 xl:col-span-1">
              <Button type="submit" className="w-full gap-2 h-10">
                <CalcIcon className="h-4 w-4" /> تحديث التقييم
              </Button>
            </div>
          </form>
        </div>
      </div>

      <Separator className="my-2 bg-border/50" />

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <div className="xl:col-span-1">
          <PriceRangeCard range={priceRange} />
        </div>
        <div className="xl:col-span-2">
          <PricingDrivers signals={signals} />
        </div>
      </div>

      <PricingComparables comparables={comparables} />
    </div>
  );
}
