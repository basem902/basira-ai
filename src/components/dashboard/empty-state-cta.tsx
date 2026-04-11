import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Upload, Database, Sparkles } from "lucide-react";

interface Props {
  /** Whether the current user can access /admin/imports (admin or analyst role). */
  canImport?: boolean;
}

export function DashboardEmptyStateCta({ canImport = false }: Props) {
  return (
    <div className="rounded-2xl border border-dashed p-8 text-center bg-card/50">
      <div className="mx-auto h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
        <Database className="h-8 w-8 text-primary" />
      </div>
      <h3 className="text-lg font-bold mb-2">ابدأ بتحميل بياناتك</h3>
      <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
        لوحة القيادة فارغة حالياً. قم باستيراد بيانات الصفقات العقارية لبدء التحليل والحصول على رؤى ذكية لمنطقتك.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {canImport && (
          // Prefetch disabled because admin routes bounce to /dashboard for
          // non-admin/analyst roles; the RSC prefetch then reads a 307
          // redirect and surfaces a "Failed to fetch" console error even
          // when `canImport` is true (role can change mid-session).
          <Link
            href="/admin/imports"
            prefetch={false}
            className={buttonVariants({ variant: "default" })}
          >
            <Upload className="h-4 w-4 me-2" />
            استيراد بيانات جديدة
          </Link>
        )}
        <Link href="/insights" className={buttonVariants({ variant: "outline" })}>
          <Sparkles className="h-4 w-4 me-2" />
          استكشاف الرؤى الجاهزة
        </Link>
      </div>
    </div>
  );
}
