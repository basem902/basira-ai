"use client";

import * as React from "react";
import { toast } from "sonner";
import { Share2, Printer, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import { generateShareLinkAction } from "@/app/(app)/reports/_actions";

interface Props {
  reportId: string;
}

/**
 * شريط إجراءات التقرير: طباعة + توليد رابط مشاركة.
 * يستخدم حوار عرض الرابط بعد توليده بدلاً من toast لأن المستخدم
 * يحتاج لنسخ الرابط يدويًّا.
 */
export function ReportActionsToolbar({ reportId }: Props) {
  const [isPending, startTransition] = React.useTransition();
  const [shareUrl, setShareUrl] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleShare = () => {
    startTransition(async () => {
      const result = await generateShareLinkAction(reportId);
      if (result.ok && result.url) {
        setShareUrl(result.url);
        setDialogOpen(true);
      } else {
        toast.error(result.error ?? "تعذّر إنشاء رابط المشاركة");
      }
    });
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard?.writeText
      ) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("تم نسخ الرابط");
      } else {
        // Clipboard API unavailable — select + ask user to copy manually
        inputRef.current?.select();
        toast.message("حدد الرابط ثم اضغط Ctrl+C");
      }
    } catch (err) {
      console.error("[ReportActionsToolbar] copy failed:", err);
      toast.error("تعذر النسخ تلقائياً");
    }
  };

  return (
    <>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={handlePrint}
          type="button"
        >
          <Printer className="h-4 w-4" /> طباعة
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={handleShare}
          disabled={isPending}
          type="button"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Share2 className="h-4 w-4" />
          )}
          مشاركة
        </Button>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>رابط مشاركة التقرير</DialogTitle>
            <DialogDescription>
              يمكنك مشاركة هذا الرابط مع أي شخص لعرض التقرير بدون تسجيل دخول.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2">
            <Input
              ref={inputRef}
              readOnly
              value={shareUrl ?? ""}
              className="dir-ltr text-left font-mono text-xs"
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button type="button" onClick={handleCopy}>
              نسخ
            </Button>
          </div>

          <DialogFooter>
            <DialogClose
              render={
                <Button type="button" variant="outline">
                  إغلاق
                </Button>
              }
            />
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
