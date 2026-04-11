import Link from "next/link";
import { ChevronLeft } from "lucide-react"; // RTL: pointing end direction
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn("flex items-center gap-1 text-sm text-muted-foreground", className)}>
      {items.map((c, i) => {
        const isLast = i === items.length - 1;
        return (
          <div key={i} className="flex items-center gap-1">
            {c.href && !isLast ? (
              <Link href={c.href} className="hover:text-foreground transition-colors">
                {c.label}
              </Link>
            ) : (
              <span className={isLast ? "text-foreground font-medium" : ""}>{c.label}</span>
            )}
            {!isLast && <ChevronLeft className="h-4 w-4 rtl:rotate-180" />}
          </div>
        );
      })}
    </nav>
  );
}
