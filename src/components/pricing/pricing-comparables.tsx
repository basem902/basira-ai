import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileSearch } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";

interface ComparableRow {
  neighborhood_id: string;
  neighborhood_name: string;
  neighborhood_name_ar: string;
  avg_price_per_sqm: number;
  transaction_count: number;
}

interface PricingComparablesProps {
  comparables: ComparableRow[];
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export function PricingComparables({ comparables }: PricingComparablesProps) {
  return (
    <div className="rounded-xl border bg-card shadow-sm overflow-hidden mt-6">
      <div className="p-6 pb-4 border-b flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <FileSearch className="h-5 w-5 text-primary" />
            أحياء مجاورة للمقارنة
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            متوسط أسعار المتر في الأحياء المجاورة داخل نفس المدينة لمقارنة التسعير
          </p>
        </div>
      </div>
      {comparables.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={FileSearch}
            title="لا توجد أحياء مجاورة للمقارنة"
            description="لم يتم العثور على بيانات كافية للأحياء المجاورة لإجراء مقارنة التسعير."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>الحي</TableHead>
                <TableHead>الاسم بالإنجليزية</TableHead>
                <TableHead className="text-left dir-ltr w-[180px]">متوسط سعر المتر (ر.س)</TableHead>
                <TableHead className="text-left dir-ltr w-[150px]">عدد الصفقات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {comparables.map((c) => (
                <TableRow key={c.neighborhood_id}>
                  <TableCell className="font-medium">
                    <Badge variant="outline" className="font-normal bg-background">
                      {c.neighborhood_name_ar}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {c.neighborhood_name}
                  </TableCell>
                  <TableCell className="font-bold dir-ltr text-right text-emerald-700 dark:text-emerald-400">
                    {formatNumber(c.avg_price_per_sqm)}
                  </TableCell>
                  <TableCell className="dir-ltr text-right text-sm">{c.transaction_count}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
