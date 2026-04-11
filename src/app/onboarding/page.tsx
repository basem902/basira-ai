import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2 } from "lucide-react";
import { submitOnboardingAction } from "@/app/auth/actions";
import { AnimatedContainer, AnimatedItem } from "@/components/shared/animated-container";

export default function OnboardingPage() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-muted/30">
      <AnimatedContainer className="w-full max-w-md mx-4">
        <AnimatedItem className="rounded-2xl border bg-card p-8 shadow-sm flex flex-col items-center">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-6">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">أهلاً بك في بصيرة</h1>
          <p className="text-muted-foreground text-sm mb-8 text-center leading-relaxed">خطوة واحدة فقط للبدء.. قم بتأسيس منظمتك أو مكتبك لتعمل أنت وفريقك على نفس مساحة العمل.</p>
          
          <form action={submitOnboardingAction} className="w-full space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">اسم المنظمة / المكتب العقاري</label>
              <Input name="organization_name" type="text" placeholder="مثال: شركة العقارات الحديثة" required />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">دورك في الشركة</label>
              <select name="role" required defaultValue="analyst" className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="analyst">محلل تقييم / مقيّم عقاري</option>
                <option value="broker">وسيط عقاري</option>
                <option value="investor">مستثمر</option>
              </select>
            </div>
            
            <Button type="submit" className="w-full font-bold mt-4" size="lg">تأسيس الكيان والدخول للمنصة</Button>
          </form>
        </AnimatedItem>
      </AnimatedContainer>
    </div>
  );
}
