"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

interface Props {
  /** خريطة قيمة searchParam → رسالة نجاح عربية */
  successMessages?: Record<string, string>;
  /** خريطة قيمة searchParam → رسالة خطأ عربية */
  errorMessages?: Record<string, string>;
}

/**
 * يقرأ searchParams عند أول تحميل ويُطلق Toast مناسب، ثم ينظّف
 * المعطيات من الـ URL حتى لا تُعاد عند إعادة التحميل.
 *
 * ملاحظة: يجب لفّ هذا المكوّن بـ <Suspense> في الصفحات التي تستخدمه
 * لأن useSearchParams يفرض ذلك في الإنشاءات الثابتة.
 */
export function SearchParamsToast({
  successMessages = {},
  errorMessages = {},
}: Props) {
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    const success = params.get("success");
    const error = params.get("error");
    let fired = false;

    if (success && successMessages[success]) {
      toast.success(successMessages[success]);
      fired = true;
    }
    if (error && errorMessages[error]) {
      toast.error(errorMessages[error]);
      fired = true;
    }

    if (fired) {
      // تنظيف المعطيات من الـ URL حتى لا يُعاد إطلاق التوست عند الإنعاش
      const next = new URLSearchParams(params.toString());
      next.delete("success");
      next.delete("error");
      const qs = next.toString();
      router.replace(qs ? `?${qs}` : window.location.pathname, {
        scroll: false,
      });
    }
    // نعتمد فقط على params لتفادي إعادة التشغيل الناتجة عن إعادة إنشاء
    // الخرائط في كل render من الأب.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  return null;
}
