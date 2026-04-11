"use client";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SlidersHorizontal } from "lucide-react";
import { ReactNode, useState } from "react";

interface FilterDrawerProps {
  title?: string;
  children: ReactNode;
  triggerLabel?: string;
  onApply?: () => void;
  onReset?: () => void;
}

export function FilterDrawer({ title = "الفلاتر", children, triggerLabel = "فلترة", onApply, onReset }: FilterDrawerProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="outline" size="sm" className="gap-2 md:hidden">
            <SlidersHorizontal className="h-4 w-4" />
            {triggerLabel}
          </Button>
        }
      />
      <SheetContent side="right" className="w-[320px] sm:w-[380px]">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="mt-6 space-y-6">
          {children}
        </div>
        <div className="flex gap-3 mt-8">
          <Button className="flex-1" onClick={() => { onApply?.(); setOpen(false); }}>تطبيق</Button>
          <Button variant="outline" onClick={() => { onReset?.(); }}>إعادة ضبط</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
