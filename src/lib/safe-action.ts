import { createSafeActionClient } from "next-safe-action";
import { z } from "zod";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

/**
 * Base safe action client. Wraps every action with:
 * - Zod input validation
 * - Typed error handling
 * - IP / user-agent extraction from headers (for audit)
 */
export const actionClient = createSafeActionClient({
  defineMetadataSchema: () =>
    z.object({
      actionName: z.string(),
    }),
  handleServerError: (e) => {
    console.error("[action] server error:", e.message);
    return e.message || "حدث خطأ غير متوقع";
  },
});

/**
 * Authed action client — ensures a user is signed in before running.
 * Throws if no session. Inside the action, `ctx.user` / `ctx.supabase`
 * are available.
 */
export const authedActionClient = actionClient.use(async ({ next }) => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("يجب تسجيل الدخول أولاً");
  }
  return next({ ctx: { user, supabase } });
});

/**
 * Utility: pull IP + user agent from request headers (best-effort).
 * Used for audit logging.
 */
export async function getRequestContext(): Promise<{
  ip: string | null;
  userAgent: string | null;
}> {
  try {
    const h = await headers();
    const ip =
      h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      h.get("x-real-ip") ??
      null;
    const userAgent = h.get("user-agent") ?? null;
    return { ip, userAgent };
  } catch {
    return { ip: null, userAgent: null };
  }
}
