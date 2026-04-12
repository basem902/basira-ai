// إعدادات Next.js لمنصة بصيرة العقارية
import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  // ===================================================================
  // إعدادات الصور — تحديد المصادر الخارجية المسموح بها
  // ===================================================================
  images: {
    remotePatterns: [
      // Supabase Storage — مستودع الملفات والصور العقارية
      {
        protocol: "https",
        // يدعم أي مشروع Supabase بالصيغة: <project-ref>.supabase.co
        hostname: "*.supabase.co",
        port: "",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        // نطاق Supabase البديل للتخزين
        hostname: "*.supabase.in",
        port: "",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },

  // ===================================================================
  // إعدادات TypeScript
  // ===================================================================
  typescript: {
    // في بيئة الإنتاج: الإبلاغ عن أخطاء TypeScript دون إيقاف البناء
    // يُعدَّل هذا الخيار حسب متطلبات CI/CD
    ignoreBuildErrors: false,
  },

  // ===================================================================
  // رؤوس HTTP المخصصة — الأمان والأداء
  // ===================================================================
  async headers() {
    // Content Security Policy.
    //
    // NOTE on script-src:
    // Next.js App Router injects several inline <script> tags for RSC
    // payload streaming (`self.__next_f.push(...)`), hydration bootstrap,
    // and turbopack chunk loading. Strict `'self'` without `'unsafe-inline'`
    // blocks these and leaves the page blank after the initial HTML paint.
    //
    // Proper long-term fix: generate a per-request nonce in proxy.ts and
    // use `script-src 'self' 'nonce-...' 'strict-dynamic'`. Requires
    // Next.js headers API + NONCE propagation into <Script> components.
    //
    // For now we allow `'unsafe-inline'` in dev + prod. Combined with
    // `frame-ancestors 'none'`, `object-src 'none'`, and `base-uri 'self'`,
    // the XSS attack surface is still tightly scoped.
    // In dev, `'unsafe-eval'` is also required for Turbopack HMR.
    const isDev = process.env.NODE_ENV !== "production";
    const scriptSrc = [
      "'self'",
      "'unsafe-inline'",
      ...(isDev ? ["'unsafe-eval'"] : []),
    ].join(" ");

    // Keep this as a single line (no raw newlines) so browsers parse it correctly.
    const contentSecurityPolicy = [
      "default-src 'self'",
      `script-src ${scriptSrc}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.supabase.co",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.supabase.com",
      "frame-ancestors 'none'",
      "frame-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      "upgrade-insecure-requests",
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          // منع تضمين الصفحة في إطارات iframe من مواقع خارجية
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // حماية من هجمات XSS
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          // حماية Referrer
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          // سياسة أمان المحتوى — CSP
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy,
          },
        ],
      },
      {
        // تخزين الأصول الثابتة مؤقتاً لمدة سنة
        source: "/static/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Next.js build assets — immutable hashed filenames
        source: "/_next/static/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // CDN caching for app routes: 10s fresh, revalidate in background
        // Auth cookies still work via Vary: Cookie on Vercel's CDN
        source: "/((?!api|_next|auth|login|signup|forgot-password|reset-password).*)",
        headers: [
          {
            key: "Cache-Control",
            value: "s-maxage=10, stale-while-revalidate=59",
          },
        ],
      },
    ];
  },
};

// Sentry v10+ moved several webpack-only options under a `webpack` key.
// Turbopack does not support them, so they're a no-op in dev — we only keep
// them so that `next build` (still webpack for prod assets) can tree-shake
// debug logging and skip Vercel monitors. Top-level options that work on
// both bundlers (org, project, silent, widenClientFileUpload, tunnelRoute)
// stay at the root.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: "/monitoring/sentry",
  webpack: {
    reactComponentAnnotation: { enabled: true },
    treeshake: { removeDebugLogging: true },
    automaticVercelMonitors: false,
  },
});
