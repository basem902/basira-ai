"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { generateInsightAction } from "@/app/(app)/insights/_actions";

export function GenerateInsightButton() {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      onClick={() =>
        startTransition(async () => {
          const res = await generateInsightAction();
          if (res.ok) toast.success("تم توليد رؤية جديدة");
          else toast.error(res.error ?? "فشل التوليد");
        })
      }
      disabled={pending}
      className="gap-2"
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
      {pending ? "جارٍ التوليد..." : "توليد رؤية جديدة"}
    </Button>
  );
}
