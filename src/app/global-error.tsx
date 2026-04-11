'use client'

/**
 * Basira AI - Global Error Boundary
 * حد اعلى للتطبيق كاملاً — يصل عند فشل الـ root layout
 *
 * يجب ان يحتوي على <html> و <body> لانه يستبدل الـ root layout عند الفشل.
 */

import { useEffect } from 'react'

interface GlobalErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error('[global-error] root layout crashed:', error)
  }, [error])

  return (
    <html lang="ar" dir="rtl">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0b0b0c',
          color: '#f5f5f5',
          fontFamily:
            'system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif',
          padding: '1.5rem',
        }}
      >
        <div
          style={{
            maxWidth: 560,
            width: '100%',
            background: '#151518',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 12,
            padding: '2rem',
            textAlign: 'center',
          }}
        >
          <h1
            style={{
              fontSize: '1.5rem',
              margin: '0 0 0.75rem',
              fontWeight: 600,
            }}
          >
            حدث خطأ غير متوقع
          </h1>
          <p
            style={{
              margin: '0 0 1.25rem',
              color: '#b4b4b8',
              lineHeight: 1.6,
            }}
          >
            تعذّر تحميل التطبيق. يمكنك المحاولة مرة اخرى او اعادة تحميل
            الصفحة.
          </p>
          {error.digest ? (
            <p
              style={{
                fontSize: '0.75rem',
                color: '#6b6b70',
                margin: '0 0 1.25rem',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              }}
            >
              رمز الخطأ: {error.digest}
            </p>
          ) : null}
          <div
            style={{
              display: 'flex',
              gap: '0.5rem',
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <button
              onClick={() => reset()}
              style={{
                background: '#7c5cff',
                color: '#ffffff',
                border: 'none',
                borderRadius: 8,
                padding: '0.6rem 1.2rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              اعادة المحاولة
            </button>
            <button
              onClick={() => {
                if (typeof window !== 'undefined') window.location.reload()
              }}
              style={{
                background: 'transparent',
                color: '#f5f5f5',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 8,
                padding: '0.6rem 1.2rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              اعادة تحميل الصفحة
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
