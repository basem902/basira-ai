import { cookies } from "next/headers";

/**
 * Name of the httpOnly cookie that records the user's "remember me" choice.
 * Read by src/lib/supabase/server.ts to extend auth-cookie maxAge,
 * and by src/proxy.ts (Agent 3) to set idle-timeout windows.
 */
export const SESSION_REMEMBER_COOKIE = "basira_session_remember";

/** 30 days in seconds — "remember me" maxAge. */
export const REMEMBER_ME_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

/** 24 hours in seconds — fallback session maxAge when remember-me is off.
 * (The actual cookie still becomes session-only in the browser because
 * we set no maxAge on auth cookies in that case; this constant is used
 * by idle-timeout logic.) */
export const DEFAULT_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24;

export async function setRememberCookie(remember: boolean) {
  const jar = await cookies();
  if (remember) {
    jar.set(SESSION_REMEMBER_COOKIE, "1", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: REMEMBER_ME_MAX_AGE_SECONDS,
    });
  } else {
    jar.delete(SESSION_REMEMBER_COOKIE);
  }
}

export async function readRememberCookie(): Promise<boolean> {
  const jar = await cookies();
  return jar.get(SESSION_REMEMBER_COOKIE)?.value === "1";
}

/** Clear on sign-out. */
export async function clearRememberCookie() {
  const jar = await cookies();
  jar.delete(SESSION_REMEMBER_COOKIE);
}
