import { type NextRequest, NextResponse } from 'next/server'
import {
  updateSession,
  type SessionProfile,
  type SessionProfileCache,
} from '@/lib/supabase/middleware'
import {
  ACTIVITY_COOKIE,
  SESSION_REMEMBER_COOKIE,
  evaluateIdleWindow,
  evaluateMaxSessionAge,
  readActivityCookie,
  writeActivityCookie,
} from '@/lib/idle-timeout'

// Routes that do not require authentication
const PUBLIC_ROUTES = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/auth/callback',
  '/r', // Public shared report viewer (token-gated at page level)
  '/',
]

// Routes restricted to admin and analyst roles
const ADMIN_ROUTES = ['/admin']

// ── Per-request session cache ─────────────────────────────────────────────
// During a single page render, the browser typically fires several requests
// in rapid succession (RSC payload, prefetches, assets that still hit
// middleware). Without a cache, each one triggers a fresh RPC round-trip to
// Supabase. This module-level Map memoizes the resolved profile for a short
// TTL so those sibling requests reuse one DB lookup.
//
// Cache is keyed by user id and bounded implicitly by TTL expiry — no LRU
// needed at this scale because only a handful of users hit the same server
// instance within any 5-second window and stale entries are dropped on read.
interface CachedProfile {
  profile: SessionProfile
  expiresAt: number
}

const SESSION_CACHE_TTL_MS = 5_000
const sessionCache = new Map<string, CachedProfile>()

const profileCache: SessionProfileCache = {
  get(userId) {
    const entry = sessionCache.get(userId)
    if (!entry) return null
    if (entry.expiresAt <= Date.now()) {
      sessionCache.delete(userId)
      return null
    }
    return entry.profile
  },
  set(userId, profile) {
    sessionCache.set(userId, {
      profile,
      expiresAt: Date.now() + SESSION_CACHE_TTL_MS,
    })
  },
}

export async function proxy(request: NextRequest) {
  const { supabaseResponse, user, profile, jwtIssuedAt } = await updateSession(
    request,
    profileCache
  )
  const { pathname } = request.nextUrl

  const isPublicRoute = PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )

  const isAdminRoute = ADMIN_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )

  // ── Session protection (authed users only) ────────────────────────────
  // These checks run BEFORE route-level redirects so that a timed-out session
  // on a protected route bounces straight to /login with a reason — not to
  // /dashboard or /onboarding via some other branch below.
  //
  // Remember-me widens the idle window from 30 minutes to 7 days. The hard
  // max-age ceiling (30 days from JWT issuance) applies regardless of remember.
  if (user) {
    const remember =
      request.cookies.get(SESSION_REMEMBER_COOKIE)?.value === '1'

    // Idle timeout check
    const lastActivity = readActivityCookie(request)
    const idleCheck = evaluateIdleWindow(lastActivity, remember)
    if (idleCheck.expired) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('reason', idleCheck.reason!)
      const resp = NextResponse.redirect(url)
      resp.cookies.delete(ACTIVITY_COOKIE)
      resp.cookies.delete(SESSION_REMEMBER_COOKIE)
      return resp
    }

    // Hard max session age check (from JWT iat claim)
    const maxCheck = evaluateMaxSessionAge(jwtIssuedAt)
    if (maxCheck.expired) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('reason', maxCheck.reason!)
      const resp = NextResponse.redirect(url)
      resp.cookies.delete(ACTIVITY_COOKIE)
      resp.cookies.delete(SESSION_REMEMBER_COOKIE)
      return resp
    }
  }

  // ── Unauthenticated users ──────────────────────────────────────────────
  // If the user is not signed in and tries to access a protected route,
  // redirect them to the login page.
  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirectTo', pathname)
    return NextResponse.redirect(url)
  }

  // ── Authenticated user on /login ───────────────────────────────────────
  // Already signed-in users visiting /login should go to the dashboard.
  if (user && pathname === '/login') {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // ── Onboarding check ──────────────────────────────────────────────────
  // Authorization-sensitive data is now sourced from the DB via `profile`
  // rather than from JWT app_metadata (which can be stale or forged).
  if (user && !isPublicRoute && pathname !== '/onboarding') {
    if (!profile?.org_id) {
      const url = request.nextUrl.clone()
      url.pathname = '/onboarding'
      return NextResponse.redirect(url)
    }
  }

  // ── Admin route protection ─────────────────────────────────────────────
  // Only users with role "admin" or "analyst" may access /admin/* routes.
  // Role is read from the `profiles` table (trusted source) not from JWT.
  if (user && isAdminRoute) {
    const role = profile?.role ?? 'investor'

    if (role !== 'admin' && role !== 'analyst') {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      return NextResponse.redirect(url)
    }
  }

  // ── Bump activity timestamp ──────────────────────────────────────────
  // Every matched request from an authed user that reaches this point
  // resets the idle clock. The matcher already excludes static/PWA assets
  // and the /api namespace, so this runs on real page navigations and RSC
  // prefetches but not on every image fetch.
  if (user) {
    const remember =
      request.cookies.get(SESSION_REMEMBER_COOKIE)?.value === '1'
    writeActivityCookie(supabaseResponse, remember)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static       (static files)
     * - _next/image        (image optimization)
     * - favicon.ico        (browser favicon)
     * - manifest.webmanifest (PWA manifest — public)
     * - sw.js              (service worker — public)
     * - robots.txt, sitemap.xml (public SEO files)
     * - public assets      (svg, png, jpg, webp, ico, webmanifest, etc.)
     * - api routes         (handled separately)
     */
    '/((?!_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|sw\\.js|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$|api/).*)',
  ],
}
