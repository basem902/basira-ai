import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, ArrowRight, CheckCircle, AlertCircle } from "lucide-react";
import Link from "next/link";
import { AnimatedContainer, AnimatedItem } from "@/components/shared/animated-container";
import { forgotPasswordAction } from "@/app/auth/actions";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-muted/30">
      <AnimatedContainer className="w-full max-w-md mx-4">
        <AnimatedItem className="rounded-2xl border bg-card p-8 shadow-sm flex flex-col items-center">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-6">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">استعادة كلمة المرور</h1>
          <p className="text-muted-foreground text-sm mb-6 text-center">
            أدخل بريدك الإلكتروني المسجل وسنرسل لك رابط إعادة التعيين.
          </p>

          {params?.success === "true" ? (
            <div className="w-full rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 p-6 flex flex-col items-center text-center gap-3">
              <CheckCircle className="h-10 w-10 text-emerald-500" />
              <h3 className="font-semibold text-emerald-700 dark:text-emerald-400">تم الإرسال بنجاح!</h3>
              <p className="text-sm text-emerald-600 dark:text-emerald-300">
                تحقق من بريدك الإلكتروني واتبع الرابط لإعادة تعيين كلمة المرور. قد تحتاج لمراجعة مجلد الرسائل غير المرغوب فيها.
              </p>
            </div>
          ) : (
            <form action={forgotPasswordAction} className="w-full space-y-4">
              {params?.error === "invalid-email" && (
                <div className="w-full rounded-md bg-destructive/10 p-3 flex items-start gap-3 text-sm text-destructive">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <p>الرجاء إدخال بريد إلكتروني صالح.</p>
                </div>
              )}
              <div className="space-y-2">
                <label className="text-sm font-medium">البريد الإلكتروني</label>
                <Input name="email" type="email" placeholder="name@company.com" required className="dir-ltr text-left" />
              </div>
              <Button type="submit" className="w-full font-bold">
                إرسال رابط الاستعادة
              </Button>
            </form>
          )}

          <div className="mt-8 text-sm flex items-center gap-2">
            <ArrowRight className="h-3 w-3" />
            <Link href="/login" className="text-primary hover:underline font-bold">العودة لتسجيل الدخول</Link>
          </div>
        </AnimatedItem>
      </AnimatedContainer>
    </div>
  );
}
