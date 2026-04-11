// الملف الجذري للتطبيق — يُطبَّق على جميع الصفحات
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

import { ThemeProvider } from "@/providers/theme-provider";
import { AuthProvider } from "@/providers/auth-provider";
import { QueryProvider } from "@/providers/query-provider";
import { ServiceWorkerRegistrar } from "@/components/pwa/service-worker-registrar";

// ===================================================================
// الخطوط — يتم تحميلها ذاتياً بدون طلبات خارجية لخوادم Google
// ===================================================================

/**
 * الخط الأساسي: IBM Plex Sans Arabic
 * مُصمَّم خصيصاً للنص العربي مع دعم كامل للاتجاه RTL
 */
const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["arabic", "latin"],
  // المتغير الذي يُستخدم في globals.css وفي @theme
  variable: "--font-ibm-plex-arabic",
  display: "swap",
  preload: true,
  fallback: ["Tahoma", "Arial", "sans-serif"],
});

/**
 * الخط الثانوي: Inter
 * يُستخدم للأرقام والنصوص اللاتينية والعناصر التقنية
 */
const inter = Inter({
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["latin"],
  // المتغير الذي يُستخدم في globals.css وفي @theme
  variable: "--font-inter",
  display: "swap",
  preload: true,
  fallback: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
});

// ===================================================================
// البيانات الوصفية — تحسين محركات البحث والمشاركة الاجتماعية
// ===================================================================

export const metadata: Metadata = {
  title: "بصيرة | منصة الاستخبارات العقارية",
  description:
    "منصة بصيرة للذكاء الاصطناعي العقاري — تحليلات متقدمة وبيانات السوق العقاري في الوقت الفعلي لاتخاذ قرارات استثمارية أذكى",
  applicationName: "بصيرة",
  keywords: ["عقارات", "ذكاء اصطناعي", "استثمار عقاري", "تحليل السوق", "بصيرة"],
  authors: [{ name: "Basira AI" }],
  creator: "Basira AI",
  // Open Graph — المشاركة عبر وسائل التواصل الاجتماعي
  openGraph: {
    type: "website",
    locale: "ar_SA",
    siteName: "بصيرة",
    title: "بصيرة | منصة الاستخبارات العقارية",
    description:
      "منصة بصيرة للذكاء الاصطناعي العقاري — تحليلات متقدمة وبيانات السوق العقاري في الوقت الفعلي",
  },
  // Twitter / X
  twitter: {
    card: "summary_large_image",
    title: "بصيرة | منصة الاستخبارات العقارية",
    description:
      "منصة بصيرة للذكاء الاصطناعي العقاري — تحليلات متقدمة وبيانات السوق العقاري في الوقت الفعلي",
  },
  // PWA — apple وmicrosoft
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "بصيرة",
  },
  formatDetection: {
    telephone: false,
  },
};

// ===================================================================
// إعدادات نافذة العرض — منفصلة عن البيانات الوصفية (Next.js 15+)
// ===================================================================

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  // لون سمة التطبيق في المتصفحات الداعمة
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0f0f" },
  ],
  colorScheme: "light dark",
};

// ===================================================================
// التخطيط الجذري
// ===================================================================

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // dir="rtl" — اتجاه النص من اليمين إلى اليسار للواجهة العربية
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmPlexSansArabic.variable} ${inter.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        {/* PWA — إمكانية التثبيت كتطبيق على أجهزة Apple */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body
        className="font-sans antialiased min-h-screen flex flex-col bg-background text-foreground"
      >
        <ThemeProvider>
          <AuthProvider>
            <QueryProvider>
              {children}
            </QueryProvider>
          </AuthProvider>
          <Toaster position="top-center" richColors closeButton dir="rtl" />
        </ThemeProvider>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
