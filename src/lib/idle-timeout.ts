import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_REMEMBER_COOKIE } from '@/lib/session-cookie'

// ── Cookie names ──────────────────────────────────────────────────────────
/** Last-activity timestamp cookie (httpOnly, unix millis as string). */
export const ACTIVITY_COOKIE = 'basira_last_activity'

// ── Idle windows ──────────────────────────────────────────────────────────
/** 30 minutes without remember-me. */
export const IDLE_WITHOUT_REMEMBER_MS = 30 * 60 * 1000
/** 7 days with remember-me. */
export const IDLE_WITH_REMEMBER_MS = 7 * 24 * 60 * 60 * 1000
/** Hard cap: 30 days since JWT issue time, regardless of activity. */
export const MAX_SESSION_AGE_MS = 30 * 24 * 60 * 60 * 1000

/**
 * Activity cookie should live as long as the idle window it guards. If the
 * cookie expired before the window did, the next request would look like a
 * brand-new session and the user would skate past the check.
 */
export function activityCookieMaxAgeSeconds(remember: boolean): number {
  return remember ? 7 * 24 * 60 * 60 : 30 * 60
}

// ── Result type ───────────────────────────────────────────────────────────
export interface IdleCheckResult {
  /** True if the session should be terminated. */
  expired: boolean
  /** Reason label — used in the redirect query string. */
  reason?: 'idle-timeout' | 'max-age-exceeded'
  /** Updated activity timestamp to write back (always Date.now() unless expired). */
  now: number
}

// ── Pure logic: idle window ───────────────────────────────────────────────
/**
 * Given the current activity timestamp + remember flag, decide whether to
 * terminate the session.
 *
 * No cookie on disk (null) means the first request after login — we allow it
 * and let the caller write a fresh stamp. That avoids a chicken-and-egg
 * scenario where freshly-logged-in users are bounced straight back to /login.
 */
export function evaluateIdleWindow(
  lastActivityMs: number | null,
  remember: boolean,
  now: number = Date.now()
): IdleCheckResult {
  if (lastActivityMs === null) {
    return { expired: false, now }
  }
  const window = remember ? IDLE_WITH_REMEMBER_MS : IDLE_WITHOUT_REMEMBER_MS
  if (now - lastActivityMs > window) {
    return { expired: true, reason: 'idle-timeout', now }
  }
  return { expired: false, now }
}

// ── Pure logic: max session age ───────────────────────────────────────────
/**
 * Enforce a hard ceiling on session age from the JWT `iat` claim (seconds).
 * Independent of activity — even a perfectly-active user gets logged out
 * after MAX_SESSION_AGE_MS.
 */
export function evaluateMaxSessionAge(
  jwtIssuedAtSeconds: number | null,
  now: number = Date.now()
): IdleCheckResult {
  if (jwtIssuedAtSeconds === null) return { expired: false, now }
  const issuedMs = jwtIssuedAtSeconds * 1000
  if (now - issuedMs > MAX_SESSION_AGE_MS) {
    return { expired: true, reason: 'max-age-exceeded', now }
  }
  return { expired: false, now }
}

// ── Cookie helpers ────────────────────────────────────────────────────────
/** Read last-activity cookie value as number or null. */
export function readActivityCookie(request: NextRequest): number | null {
  const raw = request.cookies.get(ACTIVITY_COOKIE)?.value
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

/** Write the activity cookie on a NextResponse. */
export function writeActivityCookie(
  response: NextResponse,
  remember: boolean,
  now: number = Date.now()
): void {
  response.cookies.set(ACTIVITY_COOKIE, String(now), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: activityCookieMaxAgeSeconds(remember),
  })
}

export { SESSION_REMEMBER_COOKIE }
