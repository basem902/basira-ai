# النشر على Railway

دليل النشر الكامل لمنصة Basira AI على Railway.

## المتطلبات المسبقة

- حساب Railway: https://railway.app
- Railway CLI: `npm i -g @railway/cli`
- تسجيل الدخول: `railway login`
- GitHub repo متصل (اختياري — يمكن استخدام CLI فقط)

## المتغيرات البيئية المطلوبة

### إلزامية
```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
NEXT_PUBLIC_SITE_URL=https://<your-railway-domain>.up.railway.app
```

### اختيارية
```bash
# LLM integration — يُفعّل مولدات الذكاء الاصطناعي الحقيقية
ANTHROPIC_API_KEY=sk-ant-...

# Sentry — رصد الأخطاء
NEXT_PUBLIC_SENTRY_DSN=https://...@sentry.io/...
NEXT_PUBLIC_SENTRY_ENV=production
SENTRY_ORG=<org>
SENTRY_PROJECT=<project>
SENTRY_AUTH_TOKEN=<token>
```

## النشر عبر CLI

```bash
# 1. من مجلد المشروع
cd basira-ai

# 2. أنشئ مشروع Railway جديد
railway init

# 3. ضبط المتغيرات البيئية
railway variables set \
  NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co" \
  NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJ..." \
  SUPABASE_SERVICE_ROLE_KEY="eyJ..."

# 4. رفع + نشر
railway up

# 5. افتح الدومين المولَّد
railway domain
```

## النشر عبر GitHub (موصى به)

1. اذهب إلى https://railway.app/new
2. اختر **Deploy from GitHub repo**
3. اختر `basem902/basira-ai`
4. أضف المتغيرات البيئية من قائمة Variables
5. Railway ينشر تلقائياً على كل push إلى `master`

## بعد النشر — خطوات إلزامية

### 1. حدّث Supabase Redirect URLs

من لوحة Supabase → Authentication → URL Configuration:

```
Site URL:            https://<your-app>.up.railway.app
Redirect URLs:       https://<your-app>.up.railway.app/auth/callback
                     https://<your-app>.up.railway.app/reset-password
```

### 2. حدّث `NEXT_PUBLIC_SITE_URL`

```bash
railway variables set NEXT_PUBLIC_SITE_URL="https://<your-app>.up.railway.app"
```

ثم أعد النشر:

```bash
railway redeploy
```

### 3. طبّق migrations القاعدة (إذا لم تكن مطبّقة)

إذا كنت تنشر على بيئة Supabase جديدة، طبّق ملفات `supabase/migrations/` بالترتيب من `001_` إلى `013_`.

## الاختبار المحلي للإنتاج

قبل النشر، اختبر بناء الإنتاج محلياً:

```bash
npm run build
npm run start
# افتح http://localhost:3000
```

## Troubleshooting

### "Failed to fetch" في dashboard
- تأكد من أن `NEXT_PUBLIC_SUPABASE_URL` و `NEXT_PUBLIC_SUPABASE_ANON_KEY` مضبوطان
- تأكد من أن المستخدم له دور `admin` أو `analyst` للوصول إلى `/admin/*`

### شاشة سوداء بعد Login
- تأكد من أن Supabase Redirect URLs تشمل دومين Railway
- تأكد من أن CSP يسمح بـscripts inline (موجود في next.config.ts)

### Port binding failed
- `package.json start` يستخدم `${PORT:-3000}` — Railway يحقن `PORT` تلقائياً

### Sentry warnings
- اتركه بدون DSN لتعطيله، أو أضف DSN صالح

## الأوامر المفيدة

```bash
railway logs          # عرض logs مباشرة
railway status        # حالة النشر الحالية
railway variables     # عرض كل المتغيرات
railway domain        # عرض الدومينات المرتبطة
railway redeploy      # إعادة النشر بدون تغيير كود
railway down          # إيقاف الخدمة
```

## الموارد

- Railway docs: https://docs.railway.app
- Next.js on Railway: https://docs.railway.app/guides/nextjs
- Basira AI repo: https://github.com/basem902/basira-ai
