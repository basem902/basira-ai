import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { SESSION_REMEMBER_COOKIE } from '@/lib/session-cookie'

/** 30 days in seconds — matches REMEMBER_ME_MAX_AGE_SECONDS in session-cookie.ts. */
const REMEMBER_ME_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            const remember =
              cookieStore.get(SESSION_REMEMBER_COOKIE)?.value === '1'
            cookiesToSet.forEach(({ name, value, options }) => {
              // Only extend Supabase auth cookies. Don't touch other cookies.
              const isAuthCookie =
                name.startsWith('sb-') && name.includes('auth-token')
              const finalOptions =
                isAuthCookie && remember
                  ? { ...options, maxAge: REMEMBER_ME_MAX_AGE_SECONDS }
                  : options
              cookieStore.set(name, value, finalOptions)
            })
          } catch (err) {
            // The `setAll` method is called from a Server Component where
            // cookies cannot be set. This is expected and ignored in that
            // case — the middleware is responsible for refreshing sessions.
            // Log in production to help diagnose cookie write failures.
            if (typeof err === 'object' && err !== null && 'message' in err) {
              console.warn('[supabase/server] setAll failed:', (err as Error).message)
            }
          }
        },
      },
    }
  )
}
