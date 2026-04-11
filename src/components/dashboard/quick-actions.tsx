import { Button } from "@/components/ui/button";
import { FileText, LineChart, Calculator, Search, MapPin, Import } from "lucide-react";
import Link from "next/link";

const actions = [
  { label: "تقرير جديد", icon: FileText, href: "/reports", color: "text-blue-500" },
  { label: "مذكرة استثمارية", icon: LineChart, href: "/investment-memos", color: "text-emerald-500" },
  { label: "تقييم أرض", icon: Calculator, href: "/land-assistant", color: "text-violet-500" },
  { label: "استعلام حي", icon: Search, href: "/intelligence/neighborhoods", color: "text-amber-500" },
  { label: "محاكاة سيناريو", icon: MapPin, href: "/scenario-simulator", color: "text-rose-500" },
  { label: "استيراد بيانات", icon: Import, href: "/admin/imports", color: "text-cyan-500" },
];

export function QuickActions() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {actions.map((action) => (
        <Link key={action.href} href={action.href}>
          <Button
            variant="outline"
            className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:bg-muted/50 transition-all"
          >
            <action.icon className={`h-5 w-5 ${action.color}`} />
            <span className="text-xs font-medium">{action.label}</span>
          </Button>
        </Link>
      ))}
    </div>
  );
}
