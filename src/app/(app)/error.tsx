'use client'

/**
 * Basira AI - (app) Error Boundary
 * حد خطأ لمجموعة (app) — يعرض عند فشل اي صفحة داخل المسارات المحمية
 */

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

interface AppErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function AppError({ error, reset }: AppErrorProps) {
  useEffect(() => {
    console.error('[(app)/error] route crashed:', error)
  }, [error])

  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center p-6">
      <Card className="w-full max-w-md p-6 text-center">
        <div className="flex flex-col items-center gap-3">
          <div className="text-lg font-semibold">حدث خطأ اثناء تحميل هذه الصفحة</div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            تعذّر اكمال العملية. يمكنك المحاولة مجدداً او العودة للخلف.
          </p>
          {error.digest ? (
            <p className="mt-1 font-mono text-[0.7rem] text-muted-foreground/70">
              رمز الخطأ: {error.digest}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <Button onClick={() => reset()}>اعادة المحاولة</Button>
            <Button
              variant="outline"
              onClick={() => {
                if (typeof window !== 'undefined') window.history.back()
              }}
            >
              العودة للخلف
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
