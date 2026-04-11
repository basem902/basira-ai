import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, ShieldCheck, AlertCircle } from "lucide-react";
import Link from "next/link";
import { AnimatedContainer, AnimatedItem } from "@/components/shared/animated-container";
import { resetPasswordAction } from "@/app/auth/actions";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; code?: string; token?: string }>;
}) {
  const params = await searchParams;

  const errorMessage = (() => {
    switch (params?.error) {
      case "too-short":
        return "يجب أن تكون كلمة المرور 8 أحرف على الأقل.";
      case "mismatch":
        return "كلمتا المرور غير متطابقتين.";
      case "invalid-input":
        return "الرجاء تعبئة جميع الحقول.";
      case "update-failed":
        return "تعذّر تحديث كلمة المرور. قد يكون رابط إعادة التعيين منتهي الصلاحية.";
      default:
        return null;
    }
  })();

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-muted/30">
      <AnimatedContainer className="w-full max-w-md mx-4">
        <AnimatedItem className="rounded-2xl border bg-card p-8 shadow-sm flex flex-col items-center">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-6">
            <ShieldCheck className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">تعيين كلمة مرور جديدة</h1>
          <p className="text-muted-foreground text-sm mb-6 text-center">
            اختر كلمة مرور قوية جديدة لحسابك في منصة بصيرة.
          </p>

          {errorMessage && (
            <div className="mb-6 w-full rounded-md bg-destructive/10 p-3 flex items-start gap-3 text-sm text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <p>{errorMessage}</p>
            </div>
          )}

          <form action={resetPasswordAction} className="w-full space-y-4">
            {params?.code && <input type="hidden" name="code" value={params.code} />}
            {params?.token && <input type="hidden" name="token" value={params.token} />}
            <div className="space-y-2">
              <label className="text-sm font-medium">كلمة المرور الجديدة</label>
              <Input name="password" type="password" placeholder="••••••••" required className="dir-ltr text-left" minLength={8} />
              <p className="text-[11px] text-muted-foreground">يجب أن تكون 8 أحرف على الأقل</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">تأكيد كلمة المرور</label>
              <Input name="confirm_password" type="password" placeholder="••••••••" required className="dir-ltr text-left" minLength={8} />
            </div>
            <Button type="submit" className="w-full font-bold">
              حفظ كلمة المرور الجديدة
            </Button>
          </form>

          <div className="mt-8 text-sm">
            <Link href="/login" className="text-primary hover:underline font-bold">العودة لتسجيل الدخول</Link>
          </div>
        </AnimatedItem>
      </AnimatedContainer>
    </div>
  );
}
