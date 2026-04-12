import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/shared/password-input";
import { Building2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { loginAction } from "@/app/auth/actions";
import { AnimatedContainer, AnimatedItem } from "@/components/shared/animated-container";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-muted/30">
      <AnimatedContainer className="w-full max-w-md mx-4">
        <AnimatedItem className="rounded-2xl border bg-card p-8 shadow-sm flex flex-col items-center">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-6">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">تسجيل الدخول لبصيرة</h1>
          <p className="text-muted-foreground text-sm mb-6 text-center">أهلاً بعودتك! الرجاء إدخال البريد الإلكتروني للوصول إلى المنصة.</p>
          
          {params?.error === "email-not-confirmed" && (
            <div className="mb-6 w-full rounded-md bg-destructive/10 p-3 flex items-start gap-3 text-sm text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <p>حسابك يتطلب تفعيلاً. يرجى مراجعة صندوق بريدك للرسالة أو التوجه للوحة Supabase &gt; Authentication لتأكيد حسابك يدوياً!</p>
            </div>
          )}

          {params?.message === "check-email" && (
            <div className="mb-6 w-full rounded-md bg-primary/10 p-3 flex items-start gap-3 text-sm text-primary">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <p>تم التسجيل بنجاح! راجع بريدك الإلكتروني لتأكيد الحساب قبل تسجيل الدخول.</p>
            </div>
          )}
          
          <form action={loginAction} className="w-full space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">البريد الإلكتروني</label>
              <Input name="email" type="email" placeholder="name@company.com" required className="dir-ltr text-left" />
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                 <label className="text-sm font-medium">كلمة المرور</label>
                 <Link href="/forgot-password" className="text-xs text-primary hover:underline">نسيت الكلمة؟</Link>
              </div>
              <PasswordInput name="password" placeholder="••••••••" required />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                name="remember_me"
                id="remember_me"
                defaultChecked
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <label htmlFor="remember_me" className="text-sm text-muted-foreground cursor-pointer">
                تذكرني لمدة 30 يوماً
              </label>
            </div>

            <Button type="submit" className="w-full font-bold mb-2">تسجيل الدخول</Button>
            
            <div className="relative my-6">
               <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
               <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">أو باستخدام</span></div>
            </div>
            
            <Button variant="outline" type="button" disabled className="w-full gap-2">
                <svg viewBox="0 0 24 24" className="h-4 w-4"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Google (قريباً)
            </Button>
          </form>
          
          <div className="mt-8 text-sm">
             ليس لديك حساب؟ <Link href="/signup" className="text-primary hover:underline font-bold">أنشئ حسابك الآن</Link>
          </div>
        </AnimatedItem>
      </AnimatedContainer>
    </div>
  );
}
