import { cn } from "@/lib/utils";

interface MemoSectionProps {
  title: string;
  content: string;
  highlight?: boolean;
  className?: string;
}

export function MemoSection({ title, content, highlight = false, className }: MemoSectionProps) {
  return (
    <div className={cn(
      "rounded-xl border p-6 shadow-sm",
      highlight ? "bg-primary/5 border-primary/20" : "bg-card",
      className
    )}>
      <h3 className="font-semibold text-lg mb-4">{title}</h3>
      <div className="text-sm text-muted-foreground leading-[1.8] whitespace-pre-line">{content}</div>
    </div>
  );
}
