"use client";

import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useEffect } from "react";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error("[intelligence/neighborhoods/[id] error]:", error);
  }, [error]);

  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-8 w-8 text-destructive" />
      </div>
      <h2 className="text-xl font-bold">حدث خطأ أثناء تحميل استخبارات الأحياء</h2>
      <p className="text-sm text-muted-foreground max-w-md">
        نعتذر عن الإزعاج. يمكنك إعادة المحاولة أو الرجوع لاحقاً.
      </p>
      {error.digest && (
        <p className="text-xs text-muted-foreground font-mono">رمز الخطأ: {error.digest}</p>
      )}
      <Button onClick={reset} variant="outline" className="gap-2">
        <RefreshCw className="h-4 w-4" />
        إعادة المحاولة
      </Button>
    </div>
  );
}
