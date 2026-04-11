"use server";

import {
  signIn,
  signUp,
  signOut as authSignOut,
  completeOnboarding,
  sendPasswordReset,
  updatePassword,
  getUser,
  updateProfile,
} from "@/services/auth.service";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { UserRole } from "@/types/database";
import { rateLimit, type RateLimitOptions } from "@/lib/rate-limit";
import { writeAudit } from "@/lib/audit";
import {
  setRememberCookie,
  clearRememberCookie,
} from "@/lib/session-cookie";
import {
  actionClient,
  authedActionClient,
  getRequestContext,
} from "@/lib/safe-action";

// ============================================================================
// Allowed onboarding roles — security whitelist
// ============================================================================
// IMPORTANT: "admin" is intentionally excluded. Admin roles must NEVER be
// self-assigned through the onboarding form (role injection protection).
const ALLOWED_ONBOARDING_ROLES = ["investor", "broker", "analyst"] as const;

// ============================================================================
// Rate limit policies per action
// ============================================================================
const RL_LOGIN: RateLimitOptions = { maxTokens: 10, refillInterval: 15 * 60_000 };
const RL_REGISTER: RateLimitOptions = { maxTokens: 5, refillInterval: 60 * 60_000 };
const RL_FORGOT_PASSWORD: RateLimitOptions = { maxTokens: 5, refillInterval: 15 * 60_000 };
const RL_RESET_PASSWORD: RateLimitOptions = { maxTokens: 10, refillInterval: 10 * 60_000 };
const RL_UPDATE_PROFILE: RateLimitOptions = { maxTokens: 20, refillInterval: 5 * 60_000 };
const RL_REQUEST_PW_CHANGE: RateLimitOptions = { maxTokens: 5, refillInterval: 15 * 60_000 };

// ============================================================================
// Zod schemas (Arabic error messages)
// ============================================================================

const emailSchema = z
  .string({ message: "بريد إلكتروني غير صالح" })
  .trim()
  .min(1, { message: "بريد إلكتروني غير صالح" })
  .email({ message: "بريد إلكتروني غير صالح" });

const passwordSchema = z
  .string({ message: "كلمة المرور مطلوبة" })
  .min(8, { message: "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل" });

const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ message: "كلمة المرور مطلوبة" })
    .min(1, { message: "كلمة المرور مطلوبة" }),
  remember_me: z.boolean().optional().default(true),
});

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  full_name: z
    .string({ message: "الاسم الكامل مطلوب" })
    .trim()
    .min(1, { message: "الاسم الكامل مطلوب" }),
});

const onboardingSchema = z.object({
  organization_name: z
    .string({ message: "اسم المنظمة مطلوب" })
    .trim()
    .min(1, { message: "اسم المنظمة مطلوب" }),
  role: z.enum(ALLOWED_ONBOARDING_ROLES, {
    message: "الدور المحدد غير صالح",
  }),
});

const forgotPasswordSchema = z.object({
  email: emailSchema,
});

const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirm_password: z.string({ message: "تأكيد كلمة المرور مطلوب" }),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "كلمتا المرور غير متطابقتين",
    path: ["confirm_password"],
  });

const updateProfileSchema = z.object({
  full_name: z
    .string({ message: "الاسم الكامل مطلوب" })
    .trim()
    .min(1, { message: "الاسم الكامل مطلوب" }),
  avatar_url: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

// ============================================================================
// Safe actions (input-validated core implementations)
// ============================================================================

const loginSafeAction = actionClient
  .metadata({ actionName: "login" })
  .inputSchema(loginSchema)
  .action(async ({ parsedInput: { email, password, remember_me } }) => {
    const meta = await getRequestContext();
    const rlKey = `login:${email.toLowerCase() || meta.ip || "anon"}`;
    const rl = rateLimit(rlKey, RL_LOGIN);
    if (!rl.allowed) {
      await writeAudit({
        userId: null,
        event: "rate_limit_blocked",
        data: { action: "loginAction", email, retryAfterMs: rl.retryAfterMs },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      redirect("/login?error=rate-limited");
    }

    // Set remember-me preference BEFORE signIn so the setAll callback in
    // supabase/server.ts can read it when Supabase writes its auth cookies.
    await setRememberCookie(remember_me);

    try {
      await signIn({ email, password });
    } catch (error: any) {
      console.error("Login failed:", error.message);
      // Clear any remember-me preference we optimistically set.
      await clearRememberCookie();
      await writeAudit({
        userId: null,
        event: "sign_in_failure",
        data: { reason: error?.message ?? "unknown", email },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      if (typeof error?.message === "string" && error.message.includes("Email not confirmed")) {
        redirect("/login?error=email-not-confirmed");
      }
      redirect("/login?error=invalid-credentials");
    }

    try {
      const u = await getUser();
      await writeAudit({
        userId: u?.id ?? null,
        event: "sign_in_success",
        data: { email, remember_me },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
    } catch {
      // best-effort audit
    }

    redirect("/dashboard");
  });

const registerSafeAction = actionClient
  .metadata({ actionName: "register" })
  .inputSchema(registerSchema)
  .action(async ({ parsedInput: { email, password, full_name } }) => {
    const meta = await getRequestContext();
    const rlKey = `register:${email.toLowerCase() || meta.ip || "anon"}`;
    const rl = rateLimit(rlKey, RL_REGISTER);
    if (!rl.allowed) {
      await writeAudit({
        userId: null,
        event: "rate_limit_blocked",
        data: { action: "registerAction", email, retryAfterMs: rl.retryAfterMs },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      redirect("/register?error=rate-limited");
    }

    let authData;
    try {
      authData = await signUp({ email, password, full_name, preferred_language: "ar" });
    } catch (error: any) {
      console.error("Registration failed:", error.message);
      await writeAudit({
        userId: null,
        event: "sign_in_failure",
        data: { action: "registerAction", reason: error?.message ?? "unknown", email },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      throw new Error(error.message);
    }

    await writeAudit({
      userId: authData?.user?.id ?? null,
      event: "sign_up",
      data: { email, hasSession: !!authData?.session },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    // إذا كانت إعدادات Supabase السحابية (Dashboard) تفرض تأكيد الإيميل،
    // الجلسة ستعود فارغة وسنحتاج لتوجيه المستخدم لبريده بدل شاشة التأسيس
    if (!authData?.session) {
      redirect("/login?message=check-email");
    }

    redirect("/onboarding");
  });

const submitOnboardingSafeAction = actionClient
  .metadata({ actionName: "submitOnboarding" })
  .inputSchema(onboardingSchema)
  .action(async ({ parsedInput: { organization_name, role } }) => {
    let user;
    try {
      user = await getUser();
    } catch {
      user = null;
    }

    if (!user) {
      redirect("/login?error=session-expired");
    }

    try {
      await completeOnboarding(user.id, {
        organization_name,
        organization_name_ar: organization_name,
        role: role as UserRole,
      });
    } catch (err: any) {
      throw new Error(err.message);
    }

    redirect("/dashboard");
  });

const forgotPasswordSafeAction = actionClient
  .metadata({ actionName: "forgotPassword" })
  .inputSchema(forgotPasswordSchema)
  .action(async ({ parsedInput: { email } }) => {
    const meta = await getRequestContext();
    const emailKey = email.toLowerCase();
    const rlKey = `forgot:${emailKey}`;
    const rl = rateLimit(rlKey, RL_FORGOT_PASSWORD);
    if (!rl.allowed) {
      await writeAudit({
        userId: null,
        event: "rate_limit_blocked",
        data: { action: "forgotPasswordAction", email: emailKey, retryAfterMs: rl.retryAfterMs },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      redirect("/forgot-password?error=rate-limited");
    }

    let failureReason: string | null = null;
    try {
      await sendPasswordReset({ email });
    } catch (error: any) {
      console.error("Password reset request failed:", error?.message);
      failureReason = error?.message ?? "unknown";
      // Do not leak whether the email exists — redirect to success regardless.
    }

    await writeAudit({
      userId: null,
      event: "password_reset_requested",
      data: {
        email: emailKey,
        ok: failureReason === null,
        ...(failureReason ? { reason: failureReason } : {}),
      },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    redirect("/forgot-password?success=true");
  });

const resetPasswordSafeAction = actionClient
  .metadata({ actionName: "resetPassword" })
  .inputSchema(resetPasswordSchema)
  .action(async ({ parsedInput: { password } }) => {
    const meta = await getRequestContext();
    // Try to key rate limit on current user id; fall back to IP
    let rlUserId: string | null = null;
    try {
      const u = await getUser();
      rlUserId = u?.id ?? null;
    } catch {
      rlUserId = null;
    }
    const rlKey = `reset:${rlUserId ?? meta.ip ?? "anon"}`;
    const rl = rateLimit(rlKey, RL_RESET_PASSWORD);
    if (!rl.allowed) {
      await writeAudit({
        userId: rlUserId,
        event: "rate_limit_blocked",
        data: { action: "resetPasswordAction", retryAfterMs: rl.retryAfterMs },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      redirect("/reset-password?error=rate-limited");
    }

    try {
      await updatePassword({ new_password: password });
    } catch (error: any) {
      console.error("Password update failed:", error?.message);
      await writeAudit({
        userId: rlUserId,
        event: "sign_in_failure",
        data: { action: "resetPasswordAction", reason: error?.message ?? "unknown" },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      redirect("/reset-password?error=update-failed");
    }

    await writeAudit({
      userId: rlUserId,
      event: "password_updated",
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    redirect("/login?message=password-updated");
  });

const updateProfileSafeAction = authedActionClient
  .metadata({ actionName: "updateProfile" })
  .inputSchema(updateProfileSchema)
  .action(async ({ parsedInput: { full_name, avatar_url }, ctx: { user } }) => {
    const meta = await getRequestContext();
    const rlKey = `profile:${user.id}`;
    const rl = rateLimit(rlKey, RL_UPDATE_PROFILE);
    if (!rl.allowed) {
      await writeAudit({
        userId: user.id,
        event: "rate_limit_blocked",
        data: { action: "updateProfileAction", retryAfterMs: rl.retryAfterMs },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      redirect("/profile?error=rate-limited");
    }

    try {
      await updateProfile(user.id, {
        full_name,
        ...(avatar_url !== undefined ? { avatar_url } : {}),
      });
    } catch (error: any) {
      console.error("Profile update failed:", error?.message);
      await writeAudit({
        userId: user.id,
        event: "sign_in_failure",
        data: { action: "updateProfileAction", reason: error?.message ?? "unknown" },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      redirect("/profile?error=update-failed");
    }

    await writeAudit({
      userId: user.id,
      event: "profile_updated",
      data: { hasAvatar: avatar_url !== undefined },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    revalidatePath("/profile");
    redirect("/profile?success=profile-updated");
  });

const requestPasswordChangeSafeAction = authedActionClient
  .metadata({ actionName: "requestPasswordChange" })
  .inputSchema(z.object({}))
  .action(async ({ ctx: { user } }) => {
    if (!user.email) {
      redirect("/login?error=session-expired");
    }

    const meta = await getRequestContext();
    const rlKey = `request-pw-change:${user.id}`;
    const rl = rateLimit(rlKey, RL_REQUEST_PW_CHANGE);
    if (!rl.allowed) {
      await writeAudit({
        userId: user.id,
        event: "rate_limit_blocked",
        data: { action: "requestPasswordChangeAction", retryAfterMs: rl.retryAfterMs },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      redirect("/settings?error=rate-limited");
    }

    try {
      await sendPasswordReset({ email: user.email });
    } catch (error: any) {
      console.error("Password change request failed:", error?.message);
      await writeAudit({
        userId: user.id,
        event: "sign_in_failure",
        data: { action: "requestPasswordChangeAction", reason: error?.message ?? "unknown" },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      redirect("/settings?error=reset-failed");
    }

    await writeAudit({
      userId: user.id,
      event: "password_reset_requested",
      data: { action: "requestPasswordChangeAction" },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    revalidatePath("/settings");
    redirect("/settings?success=reset-sent");
  });

// ============================================================================
// FormData wrappers — preserve the `<form action={xxxAction}>` callsite shape.
// Each wrapper converts FormData → plain object → invokes the safe action.
// The safe action handles Zod validation, rate limiting, audit, and redirect.
// If Zod validation fails (validationErrors), we redirect with ?error=invalid-input
// so the page can display a friendly message without exposing internals.
// ============================================================================

function firstValidationError(
  validationErrors: Record<string, unknown> | undefined,
): string | null {
  if (!validationErrors) return null;
  const walk = (node: unknown): string | null => {
    if (!node) return null;
    if (Array.isArray(node)) {
      for (const item of node) {
        if (typeof item === "string") return item;
      }
      return null;
    }
    if (typeof node === "object") {
      const obj = node as Record<string, unknown>;
      if (Array.isArray(obj._errors)) {
        for (const item of obj._errors) {
          if (typeof item === "string") return item;
        }
      }
      for (const key of Object.keys(obj)) {
        if (key === "_errors") continue;
        const found = walk(obj[key]);
        if (found) return found;
      }
    }
    return null;
  };
  return walk(validationErrors);
}

export async function loginAction(formData: FormData) {
  // Native HTML checkboxes submit the string "on" when checked and are
  // absent from FormData when unchecked.
  const rememberRaw = formData.get("remember_me");
  const remember_me = rememberRaw === "on" || rememberRaw === "true" || rememberRaw === "1";

  const result = await loginSafeAction({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    remember_me,
  });
  if (result?.validationErrors) {
    redirect("/login?error=invalid-input");
  }
  if (result?.serverError) {
    redirect(`/login?error=${encodeURIComponent(result.serverError)}`);
  }
}

export async function registerAction(formData: FormData) {
  const result = await registerSafeAction({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    full_name: String(formData.get("full_name") ?? ""),
  });
  if (result?.validationErrors) {
    const msg = firstValidationError(result.validationErrors as Record<string, unknown>);
    throw new Error(msg ?? "بيانات غير صالحة");
  }
  if (result?.serverError) {
    throw new Error(result.serverError);
  }
}

export async function submitOnboardingAction(formData: FormData) {
  const result = await submitOnboardingSafeAction({
    organization_name: String(formData.get("organization_name") ?? ""),
    role: String(formData.get("role") ?? "") as (typeof ALLOWED_ONBOARDING_ROLES)[number],
  });
  if (result?.validationErrors) {
    redirect("/onboarding?error=invalid-role");
  }
  if (result?.serverError) {
    throw new Error(result.serverError);
  }
}

export async function forgotPasswordAction(formData: FormData) {
  const result = await forgotPasswordSafeAction({
    email: String(formData.get("email") ?? ""),
  });
  if (result?.validationErrors) {
    redirect("/forgot-password?error=invalid-email");
  }
  if (result?.serverError) {
    redirect("/forgot-password?error=invalid-email");
  }
}

export async function resetPasswordAction(formData: FormData) {
  const pwd = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm_password") ?? "");
  const result = await resetPasswordSafeAction({
    password: pwd,
    confirm_password: confirm,
  });
  if (result?.validationErrors) {
    // Preserve the specific legacy redirect codes
    if (pwd.length < 8) {
      redirect("/reset-password?error=too-short");
    }
    if (pwd !== confirm) {
      redirect("/reset-password?error=mismatch");
    }
    redirect("/reset-password?error=invalid-input");
  }
  if (result?.serverError) {
    redirect("/reset-password?error=update-failed");
  }
}

export async function updateProfileAction(formData: FormData) {
  const result = await updateProfileSafeAction({
    full_name: String(formData.get("full_name") ?? ""),
    avatar_url:
      typeof formData.get("avatar_url") === "string"
        ? (formData.get("avatar_url") as string)
        : undefined,
  });
  if (result?.validationErrors) {
    redirect("/profile?error=invalid-name");
  }
  if (result?.serverError) {
    // authed middleware throws when no session
    if (result.serverError.includes("تسجيل الدخول")) {
      redirect("/login?error=session-expired");
    }
    redirect("/profile?error=update-failed");
  }
}

export async function requestPasswordChangeAction() {
  const result = await requestPasswordChangeSafeAction({});
  if (result?.serverError) {
    if (result.serverError.includes("تسجيل الدخول")) {
      redirect("/login?error=session-expired");
    }
    redirect("/settings?error=reset-failed");
  }
}

// ============================================================================
// Sign-out actions
// ============================================================================

/**
 * Sign out of the current device/session.
 * Clears the remember-me preference cookie and revokes the local Supabase
 * session, then redirects to /login.
 */
export async function signOutAction() {
  const meta = await getRequestContext();
  let userId: string | null = null;
  try {
    const u = await getUser();
    userId = u?.id ?? null;
  } catch {
    userId = null;
  }

  try {
    await authSignOut();
  } catch (err) {
    console.error("[signOutAction] authSignOut failed:", err);
  } finally {
    await clearRememberCookie();
  }

  await writeAudit({
    userId,
    event: "sign_out",
    data: { scope: "local" },
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  redirect("/login?message=signed-out");
}

/**
 * Sign out of ALL devices/sessions for the current user.
 * Uses the Supabase service-role admin API to revoke every refresh token
 * globally, then clears local cookies.
 */
export async function signOutEverywhereAction() {
  const meta = await getRequestContext();

  // Resolve the current user via the server (anon) client first.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Use service-role client for the global admin sign-out.
  const { createClient: createAdminClient } = await import("@supabase/supabase-js");
  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );

  try {
    await admin.auth.admin.signOut(user.id, "global");
  } catch (err) {
    console.error("[signOutEverywhereAction] admin signOut failed:", err);
  }

  // Clear local cookies + revoke the current session too.
  try {
    await authSignOut();
  } catch (err) {
    console.error("[signOutEverywhereAction] local authSignOut failed:", err);
  }
  await clearRememberCookie();

  await writeAudit({
    userId: user.id,
    event: "sign_out",
    data: { scope: "global" },
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  redirect("/login?message=signed-out-everywhere");
}
