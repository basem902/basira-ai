import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ScoreBadgeProps {
  score: number;
  max?: number;
  className?: string;
}

export function ScoreBadge({ score, max = 10, className }: ScoreBadgeProps) {
  const percentage = (score / max) * 100;
  
  let colorClass = "bg-emerald-500 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-700"; 
  if (percentage < 40) colorClass = "bg-rose-500 hover:bg-rose-600 dark:bg-rose-600 dark:hover:bg-rose-700"; 
  else if (percentage < 70) colorClass = "bg-amber-500 hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-700"; 
  else if (percentage < 85) colorClass = "bg-indigo-500 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-700"; 

  return (
    <Badge className={cn("text-white font-bold shadow-md", colorClass, className)}>
      {score.toFixed(1)} <span className="text-[0.65em] opacity-80 ms-1 mr-0.5 font-normal">/ {max}</span>
    </Badge>
  );
}
