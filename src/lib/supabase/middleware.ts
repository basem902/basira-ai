import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export interface SessionProfile {
  id: string
  role: string | null
  org_id: string | null
}

// Optional per-request profile cache supplied by the caller (see proxy.ts).
// Kept intentionally narrow so the middleware doesn't own cache policy —
// it only consults the cache it's given. Expiry is the caller's concern.
export interface SessionProfileCache {
  get(userId: string): SessionProfile | null
  set(userId: string, profile: SessionProfile): void
}

/**
 * Parse the `iat` (issued-at) claim from a Supabase JWT without verifying the
 * signature. The token has already been validated by `supabase.auth.getUser()`
 * which contacts the auth server; here we only need the timestamp to enforce
 * the hard max-session-age ceiling in the proxy.
 *
 * Returns seconds since epoch, or null if the token is malformed or the claim
 * is missing.
 */
function parseJwtIat(token: string): number | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const decoded = JSON.parse(
      Buffer.from(
        payload.replace(/-/g, '+').replace(/_/g, '/'),
        'base64'
      ).toString('utf8')
    )
    return typeof decoded.iat === 'number' ? decoded.iat : null
  } catch {
    return null
  }
}

export async function updateSession(
  request: NextRequest,
  profileCache?: SessionProfileCache
) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          // Set cookies on the request so downstream Server Components can read them
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )

          // Create a new response that includes the updated request cookies
          supabaseResponse = NextResponse.next({
            request,
          })

          // Set cookies on the response so the browser stores them
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )

          // Forward cache-control headers from Supabase to prevent CDN caching
          // of responses that contain auth cookies
          Object.entries(headers).forEach(([key, val]) =>
            supabaseResponse.headers.set(key, val)
          )
        },
      },
    }
  )

  // Refresh the session. This call writes updated tokens to cookies via setAll
  // if a token refresh occurs. It must happen before any response is committed.
  //
  // IMPORTANT: Do NOT replace getUser() with getSession(). getUser() contacts
  // the Supabase Auth server to validate the token, while getSession() only
  // reads from local cookies and is not reliable for authorization checks.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // ── JWT issued-at for max-session-age enforcement ─────────────────────
  // getUser() above has already validated the access token with the auth
  // server, so reading the same token from the local session here is safe —
  // we only need its `iat` claim for the hard-ceiling check in the proxy.
  let jwtIssuedAt: number | null = null
  if (user) {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (session?.access_token) {
      jwtIssuedAt = parseJwtIat(session.access_token)
    }
  }

  // ── Trusted role lookup ────────────────────────────────────────────────
  // The Supabase JWT `app_metadata.role` can be stale or forged by older
  // versions of the app and must NEVER be the source of truth for
  // authorization. Resolve the role and org membership from the DB instead.
  //
  // We consolidate the profile + organization_members lookups into a single
  // `get_user_session_context` RPC call to collapse 2 round-trips into 1
  // (see supabase/migrations/011_user_session_context.sql).
  let profile: SessionProfile | null = null
  if (user) {
    // Fast path: the caller (proxy.ts) maintains a short-TTL per-user cache
    // so sibling requests during a single page render skip the DB entirely.
    const cached = profileCache?.get(user.id) ?? null
    if (cached) {
      profile = cached
    } else {
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        'get_user_session_context',
        { p_user_id: user.id }
      )

      if (rpcError) {
        console.error(
          '[middleware] get_user_session_context RPC failed:',
          rpcError.message
        )
      }

      // The SQL function returns a TABLE, so the result is an array of rows.
      const row = Array.isArray(rpcData) ? rpcData[0] : null

      profile = {
        id: user.id,
        role: row?.profile_role ?? null,
        org_id: row?.org_id ?? null,
      }

      profileCache?.set(user.id, profile)
    }
  }

  return { supabaseResponse, user, profile, jwtIssuedAt }
}
