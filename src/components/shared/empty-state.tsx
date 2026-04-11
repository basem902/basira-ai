import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  title: string;
  description: string;
  icon: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, icon: Icon, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex h-[400px] shrink-0 items-center justify-center rounded-xl border border-dashed bg-card text-center shadow-sm">
      <div className="mx-auto flex max-w-[420px] flex-col items-center justify-center text-center p-6">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted/50 mb-4">
          <Icon className="h-10 w-10 text-primary/60" />
        </div>
        <h3 className="text-xl font-semibold">{title}</h3>
        <p className="mb-8 mt-2 text-sm text-muted-foreground leading-relaxed">
          {description}
        </p>
        {actionLabel && (
          <Button onClick={onAction}>
             {actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
