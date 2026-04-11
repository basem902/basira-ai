import { cn } from "@/lib/utils";

interface ReportSectionProps {
  title: string;
  content: string;
  order?: number;
  className?: string;
}

export function ReportSection({ title, content, order, className }: ReportSectionProps) {
  return (
    <div className={cn("rounded-xl border bg-card p-6 shadow-sm", className)}>
      <div className="flex items-center gap-3 mb-4">
        {order && (
          <span className="h-7 w-7 rounded-full bg-primary/10 text-primary text-sm font-bold flex items-center justify-center shrink-0">
            {order}
          </span>
        )}
        <h3 className="font-semibold text-lg">{title}</h3>
      </div>
      <div className="text-sm text-muted-foreground leading-[1.8] whitespace-pre-line">{content}</div>
    </div>
  );
}
