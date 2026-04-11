import { Building2, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReportCoverProps {
  title: string;
  subtitle?: string;
  date?: string;
  orgName?: string;
  className?: string;
}

export function ReportCover({ title, subtitle, date, orgName, className }: ReportCoverProps) {
  return (
    <div className={cn("rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-8 md:p-12 shadow-sm", className)}>
      <div className="flex items-center gap-3 mb-6">
        <div className="h-12 w-12 rounded-xl bg-primary/20 flex items-center justify-center">
          <Building2 className="h-6 w-6 text-primary" />
        </div>
        {orgName && <span className="text-sm font-medium text-muted-foreground">{orgName}</span>}
      </div>
      <h1 className="text-2xl md:text-3xl font-bold leading-relaxed mb-3">{title}</h1>
      {subtitle && <p className="text-muted-foreground leading-relaxed max-w-2xl">{subtitle}</p>}
      {date && (
        <div className="flex items-center gap-2 mt-6 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>{date}</span>
        </div>
      )}
    </div>
  );
}
