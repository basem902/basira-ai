"use client";

import * as React from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { createWatchlistAction } from "@/app/(app)/watchlists/_actions";

interface Props {
  /** نص الزر المُشغِّل — يسمح بالمشاركة بين فتحات متعددة */
  triggerLabel?: string;
  /** إخفاء ايقونة الإضافة في الزر */
  hideIcon?: boolean;
}

/**
 * حوار إنشاء قائمة متابعة جديدة
 * يستخدم Server Action مباشرة ويستخدم useTransition
 * لإدارة حالة الإرسال + Toasts لإظهار النتائج.
 */
export function CreateWatchlistDialog({
  triggerLabel = "إنشاء قائمة جديدة",
  hideIcon = false,
}: Props) {
  const [open, setOpen] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const formRef = React.useRef<HTMLFormElement>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await createWatchlistAction(formData);
      if (result.ok) {
        toast.success("تم إنشاء القائمة بنجاح");
        formRef.current?.reset();
        setOpen(false);
      } else {
        toast.error(result.error ?? "تعذر إنشاء القائمة");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="gap-2">
            {!hideIcon && <Plus className="h-4 w-4" />}
            {triggerLabel}
          </Button>
        }
      />

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>إنشاء قائمة متابعة جديدة</DialogTitle>
          <DialogDescription>
            أدخل اسمًا ووصفًا مختصرًا لقائمة المتابعة الخاصة بك.
          </DialogDescription>
        </DialogHeader>

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-2">
            <label htmlFor="watchlist-name" className="text-sm font-medium">
              الاسم
            </label>
            <Input
              id="watchlist-name"
              name="name"
              placeholder="مثال: أحياء شمال الرياض"
              required
              autoFocus
              disabled={isPending}
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="watchlist-description"
              className="text-sm font-medium"
            >
              الوصف <span className="text-muted-foreground">(اختياري)</span>
            </label>
            <Textarea
              id="watchlist-description"
              name="description"
              rows={3}
              placeholder="وصف مختصر لهدف القائمة"
              disabled={isPending}
            />
          </div>

          <DialogFooter>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                >
                  إلغاء
                </Button>
              }
            />
            <Button type="submit" disabled={isPending}>
              {isPending ? "جاري الإنشاء..." : "إنشاء القائمة"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
