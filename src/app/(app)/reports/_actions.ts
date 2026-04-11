"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/services/auth.service";
import {
  createReport,
  createSharedLink,
} from "@/services/reports.service";
import type { ReportType } from "@/types/database";

// ============================================================================
// Schemas
// ============================================================================

const REPORT_TYPES = [
  "market_overview",
  "neighborhood_analysis",
  "investment_opportunity",
  "comparative",
  "custom",
] as const satisfies readonly ReportType[];

const createReportSchema = z.object({
  title: z
    .string({ message: "العنوان مطلوب" })
    .trim()
    .min(1, { message: "العنوان مطلوب" })
    .max(200, { message: "العنوان طويل جداً" }),
  type: z.enum(REPORT_TYPES, { message: "نوع التقرير غير صالح" }),
  description: z
    .string()
    .trim()
    .max(1000, { message: "الوصف طويل جداً" })
    .optional(),
  neighborhood_id: z
    .string()
    .uuid({ message: "معرف الحي غير صالح" })
    .nullable()
    .optional(),
});

// ============================================================================
// Helpers
// ============================================================================

type OrgLookupResult =
  | { ok: true; user: { id: string }; orgId: string }
  | { ok: false; error: string };

async function getOrgForCurrentUser(): Promise<OrgLookupResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "غير مصرح" };
  }
  const org = await getOrgContext(user.id);
  if (!org?.organization_id) {
    return { ok: false, error: "لا توجد منظمة" };
  }
  return { ok: true, user: { id: user.id }, orgId: org.organization_id };
}

function isNextRedirectError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const maybe = err as { digest?: unknown };
  return (
    typeof maybe.digest === "string" &&
    (maybe.digest as string).startsWith("NEXT_REDIRECT")
  );
}

// ============================================================================
// Actions
// ============================================================================

/**
 * انشاء تقرير جديد ثم التوجيه الى صفحة التفاصيل
 */
export async function createReportAction(
  formData: FormData,
): Promise<{ ok: false; error: string } | never> {
  const rawNeighborhood = formData.get("neighborhood_id");
  const neighborhoodId =
    typeof rawNeighborhood === "string" && rawNeighborhood.length > 0
      ? rawNeighborhood
      : null;

  const parsed = createReportSchema.safeParse({
    title: formData.get("title"),
    type: formData.get("type"),
    description:
      typeof formData.get("description") === "string" &&
      (formData.get("description") as string).length > 0
        ? (formData.get("description") as string)
        : undefined,
    neighborhood_id: neighborhoodId,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة",
    };
  }

  const ctx = await getOrgForCurrentUser();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  let newReportId: string | null = null;
  try {
    const report = await createReport(ctx.orgId, ctx.user.id, {
      title: parsed.data.title,
      description: parsed.data.description,
      type: parsed.data.type,
      neighborhood_id: parsed.data.neighborhood_id ?? undefined,
    });
    newReportId = report.id;
  } catch (err) {
    console.error("[createReportAction] createReport failed:", err);
    return { ok: false, error: "فشل إنشاء التقرير" };
  }

  revalidatePath("/reports");
  // redirect() throws a special NEXT_REDIRECT — must run outside try/catch
  redirect(`/reports/${newReportId}`);
}

/**
 * توليد رابط مشاركة لتقرير — يرجع الرابط الكامل
 */
export async function generateShareLinkAction(
  reportId: string,
): Promise<{ ok: boolean; url?: string; token?: string; error?: string }> {
  if (!reportId || typeof reportId !== "string") {
    return { ok: false, error: "معرف التقرير غير صالح" };
  }

  const ctx = await getOrgForCurrentUser();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  try {
    const link = await createSharedLink(reportId, ctx.orgId);
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ?? "";
    const url = siteUrl
      ? `${siteUrl}/r/${link.token}`
      : `/r/${link.token}`;
    return { ok: true, url, token: link.token };
  } catch (err) {
    console.error("[generateShareLinkAction] failed:", err);
    return { ok: false, error: "تعذّر إنشاء رابط المشاركة" };
  }
}
