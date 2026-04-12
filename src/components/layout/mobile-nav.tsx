"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Building2, Home, Map, Calculator, BarChart3, BellRing, FolderSearch, FileText, LineChart, Database } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";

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

export function MobileNav() {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <button
            className="inline-flex items-center justify-center rounded-lg border border-border bg-background hover:bg-muted h-11 w-11 shrink-0 lg:hidden cursor-pointer transition-colors"
          />
        }
      >
        <Menu className="h-5 w-5" />
        <span className="sr-only">فتح القائمة</span>
      </SheetTrigger>
      <SheetContent side="right" className="flex flex-col">
        <SheetTitle className="sr-only">القائمة الرئيسية</SheetTitle>
        <nav className="grid gap-2 text-lg font-medium mt-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-semibold mb-4 text-primary"
            onClick={() => setOpen(false)}
          >
            <Building2 className="h-6 w-6" />
            <span>بصيرة الذكية</span>
          </Link>
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 hover:text-foreground",
                  isActive
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground"
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
