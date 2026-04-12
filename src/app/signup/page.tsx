import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/shared/password-input";
import { Building2 } from "lucide-react";
import Link from "next/link";
import { registerAction } from "@/app/auth/actions";
import { AnimatedContainer, AnimatedItem } from "@/components/shared/animated-container";

export default function SignupPage() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-muted/30">
      <AnimatedContainer className="w-full max-w-md mx-4">
        <AnimatedItem className="rounded-2xl border bg-card p-8 shadow-sm flex flex-col items-center">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-6">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">إنشاء حساب جديد</h1>
          <p className="text-muted-foreground text-sm mb-8 text-center">أدخل بياناتك للانضمام إلى منصة الاستخبارات العقارية الأقوى.</p>
          
          <form action={registerAction} className="w-full space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">الاسم الكامل</label>
              <Input name="full_name" type="text" placeholder="اسمك الكريم" required />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">البريد الإلكتروني</label>
              <Input name="email" type="email" placeholder="name@company.com" required className="dir-ltr text-left" />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">كلمة المرور</label>
              <PasswordInput name="password" placeholder="••••••••" required />
            </div>
            
            <Button type="submit" className="w-full font-bold mt-2">إنشاء حسابي</Button>
          </form>
          
          <div className="mt-8 text-sm">
             لديك حساب بالفعل؟ <Link href="/login" className="text-primary hover:underline font-bold">سجل دخولك</Link>
          </div>
        </AnimatedItem>
      </AnimatedContainer>
    </div>
  );
}
