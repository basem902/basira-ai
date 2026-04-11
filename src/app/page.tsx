import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Building2, ArrowLeft, BarChart3, TrendingUp, ShieldCheck } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="px-6 h-16 flex items-center border-b justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-primary text-xl">
          <Building2 className="h-6 w-6" />
          بصيرة
        </Link>
        <nav className="flex items-center gap-4">
           <Link href="/login" className="text-sm font-medium hover:text-primary transition-colors">تسجيل الدخول</Link>
           <Link href="/dashboard" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">جرب المنصة</Link>
        </nav>
      </header>
      
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-24 bg-gradient-to-b from-muted/50 to-background dark:from-muted/20">
        <div className="max-w-3xl space-y-6 flex flex-col items-center">
          <Badge className="bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary border-primary/20 mb-4 px-4 py-1.5 rounded-full text-sm font-medium shadow-none">
            الذكاء الاصطناعي العقاري المتقدم
          </Badge>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight">
            استثمر في العقار بـ <span className="text-primary border-b-4 border-primary">بصيرة</span> حقيقية
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed mt-4">
            منصة متطورة تحلل آلاف الصفقات والتغيرات السوقية في مدينة جدة والمملكة. نوفر لك فرصاً استثمارية دقيقة ونصائح تسعير آنية باستخدام الذكاء الاصطناعي.
          </p>
          <div className="flex items-center justify-center gap-4 pt-6 w-full flex-col sm:flex-row">
            <Link href="/dashboard" className="inline-flex items-center justify-center rounded-md bg-primary h-14 px-8 text-md gap-2 w-full sm:w-auto font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
                الدخول للوحة القيادة
                <ArrowLeft className="h-5 w-5" />
            </Link>
            <Button size="lg" variant="outline" className="h-14 px-8 text-md w-full sm:w-auto">
              التعرف على الميزات
            </Button>
          </div>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl w-full mt-24">
          <div className="flex flex-col items-center p-6 bg-card rounded-2xl border shadow-sm hover:shadow-md transition-shadow">
            <div className="p-3 bg-primary/10 rounded-full mb-4">
              <BarChart3 className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">استخبارات الأحياء</h3>
            <p className="text-muted-foreground text-sm leading-relaxed text-center">أدوات تحليل متطورة لتقييم الزخم والسيولة والمخاطر لكل حي على حدة.</p>
          </div>
          <div className="flex flex-col items-center p-6 bg-card rounded-2xl border shadow-sm hover:shadow-md transition-shadow">
            <div className="p-3 bg-primary/10 rounded-full mb-4">
              <TrendingUp className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">التقييم الآلي</h3>
            <p className="text-muted-foreground text-sm leading-relaxed text-center">يقوم المحرك الذكي بحساب قيمة الفرصة وتوقع الاتجاهات المستقبلية للمستثمر.</p>
          </div>
          <div className="flex flex-col items-center p-6 bg-card rounded-2xl border shadow-sm hover:shadow-md transition-shadow">
            <div className="p-3 bg-primary/10 rounded-full mb-4">
              <ShieldCheck className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">بيانات موثوقة ومحدثة</h3>
            <p className="text-muted-foreground text-sm leading-relaxed text-center">نعتمد على محرك استيراد قوي لضمان جودة البيانات ودقة التقارير المولدة.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
