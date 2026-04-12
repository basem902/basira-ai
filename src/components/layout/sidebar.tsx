"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Building2, 
  Map, 
  LineChart, 
  BellRing, 
  FileText, 
  FolderSearch, 
  Home, 
  Database,
  BarChart3,
  Calculator
} from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "لوحة القيادة", href: "/dashboard", icon: Home },
  { name: "استخبارات الأحياء", href: "/intelligence/neighborhoods", icon: Map },
  { name: "مستشار التسعير", href: "/pricing", icon: Calculator },
  { name: "رؤى الذكاء الاصطناعي", href: "/insights", icon: BarChart3 },
  { name: "برج المراقبة", href: "/watchtower", icon: BellRing },
  { name: "قوائم المتابعة", href: "/watchlists", icon: FolderSearch },
  { name: "التقارير", href: "/reports", icon: FileText },
  { name: "مذكرات الاستثمار", href: "/investment-memos", icon: LineChart },
  { name: "إدارة الاستيراد", href: "/admin/imports", icon: Database },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="hidden border-e bg-muted/40 lg:block lg:w-64">
      <div className="flex h-full max-h-screen flex-col gap-2">
        <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold text-primary">
            <Building2 className="h-6 w-6" />
            <span className="">بصيرة الذكية</span>
          </Link>
        </div>
        <div className="flex-1 overflow-auto">
          <nav className="grid items-start px-2 text-sm font-medium lg:px-4 py-4 gap-1">
            {navigation.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:text-primary",
                    isActive
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-muted-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
