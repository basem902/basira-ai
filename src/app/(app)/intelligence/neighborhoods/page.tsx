import { PageHeader } from "@/components/shared/page-header";
import { NeighborhoodFilters } from "@/components/neighborhoods/neighborhood-filters";
import { NeighborhoodTable } from "@/components/neighborhoods/neighborhood-table";
import { NeighborhoodCards } from "@/components/neighborhoods/neighborhood-cards";
import { EmptyState } from "@/components/shared/empty-state";
import { MapPin } from "lucide-react";
import { getUser, getOrgContext } from "@/services/auth.service";
import { getNeighborhoods } from "@/services/neighborhoods.service";
import type { NeighborhoodWithScores } from "@/types/database";
import type { FilterParams, SortConfig, SortDirection } from "@/types/common";

export const dynamic = "force-dynamic";

interface NeighborhoodsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function NeighborhoodsPage({ searchParams }: NeighborhoodsPageProps) {
  const resolvedSearchParams = await searchParams;

  const cityId = firstValue(resolvedSearchParams.cityId);
  const districtId = firstValue(resolvedSearchParams.districtId);
  const phase = firstValue(resolvedSearchParams.phase);
  const search = firstValue(resolvedSearchParams.search);
  const sortParam = firstValue(resolvedSearchParams.sort);

  const filters: FilterParams = {};
  if (cityId) filters.city_id = cityId;
  if (districtId) filters.district_id = districtId;
  if (phase) filters.market_phase = phase;
  if (search) filters.search = search;

  let sort: SortConfig | undefined;
  if (sortParam) {
    const [field, directionRaw] = sortParam.split(":");
    const direction: SortDirection = directionRaw === "desc" ? "desc" : "asc";
    sort = { field: field || "name_ar", direction };
  }

  let neighborhoods: NeighborhoodWithScores[] = [];
  let loadError = false;

  try {
    const user = await getUser();
    if (!user) throw new Error("Unauthenticated");
    const orgContext = await getOrgContext(user.id);
    if (!orgContext) throw new Error("No organization context");

    const result = await getNeighborhoods(
      orgContext.organization_id,
      filters,
      { page: 1, per_page: 50 },
      sort
    );
    neighborhoods = result.data;
  } catch (err) {
    console.error("[intelligence/neighborhoods/page] failed to load neighborhoods:", err);
    loadError = true;
  }

  return (
    <div className="flex flex-col gap-4 pb-10 h-full">
      <PageHeader
        title="استخبارات الأحياء"
        description="استعرض أداء وتقييم كافة أحياء مدينة جدة والمملكة المدعومة بالذكاء الاصطناعي."
      />

      {loadError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          حدث خطأ أثناء تحميل الأحياء
        </div>
      )}

      <div className="mt-2">
        <NeighborhoodFilters />

        {!loadError && neighborhoods.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="لا توجد أحياء متاحة"
            description="لم يتم العثور على أحياء مطابقة للفلاتر المحددة. جرب تعديل الفلاتر أو الانتظار حتى يتم حساب الدرجات لمنظمتك."
          />
        ) : (
          !loadError && (
            <>
              <NeighborhoodTable neighborhoods={neighborhoods} />
              <NeighborhoodCards neighborhoods={neighborhoods} />
            </>
          )
        )}
      </div>
    </div>
  );
}
