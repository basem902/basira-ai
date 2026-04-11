"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/services/auth.service";
import { createMemo } from "@/services/memos.service";
import type { MemoType } from "@/types/database";

// ============================================================================
// Enums (must stay in sync with DB enums and types/database.ts)
// ============================================================================

const MEMO_TYPES = [
  "acquisition",
  "development",
  "disposition",
  "general",
] as const satisfies readonly MemoType[];

const RECOMMENDATIONS = [
  "strong_buy",
  "buy",
  "hold",
  "sell",
  "strong_sell",
] as const;

const RISK_LEVELS = ["low", "medium", "high", "very_high"] as const;

// ============================================================================
// Schema
// ============================================================================

const createMemoSchema = z.object({
  title: z
    .string({ message: "العنوان مطلوب" })
    .trim()
    .min(1, { message: "العنوان مطلوب" })
    .max(200, { message: "العنوان طويل جداً" }),
  content: z
    .string({ message: "المحتوى مطلوب" })
    .trim()
    .min(1, { message: "المحتوى مطلوب" })
    .max(10000, { message: "المحتوى طويل جداً" }),
  type: z.enum(MEMO_TYPES, { message: "نوع المذكرة غير صالح" }),
  recommendation: z.enum(RECOMMENDATIONS, {
    message: "التوصية غير صالحة",
  }),
  risk_level: z.enum(RISK_LEVELS, { message: "مستوى المخاطر غير صالح" }),
  neighborhood_id: z
    .string()
    .uuid({ message: "معرف الحي غير صالح" })
    .nullable()
    .optional(),
  property_type_id: z
    .string()
    .uuid({ message: "معرف نوع العقار غير صالح" })
    .nullable()
    .optional(),
  expected_roi: z
    .number({ message: "القيمة غير صالحة" })
    .finite()
    .min(-100, { message: "العائد المتوقع غير صالح" })
    .max(1000, { message: "العائد المتوقع غير صالح" })
    .nullable()
    .optional(),
  investment_amount: z
    .number({ message: "القيمة غير صالحة" })
    .finite()
    .min(0, { message: "مبلغ الاستثمار يجب أن يكون موجباً" })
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

function parseOptionalNumber(raw: FormDataEntryValue | null): number | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  if (s.length === 0) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

function parseOptionalString(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

// ============================================================================
// Actions
// ============================================================================

/**
 * انشاء مذكرة استثمارية جديدة ثم التوجيه الى صفحة التفاصيل
 */
export async function createMemoAction(
  formData: FormData,
): Promise<{ ok: false; error: string } | never> {
  const rawRoi = parseOptionalNumber(formData.get("expected_roi"));
  const rawAmount = parseOptionalNumber(formData.get("investment_amount"));

  if (Number.isNaN(rawRoi)) {
    return { ok: false, error: "العائد المتوقع غير صالح" };
  }
  if (Number.isNaN(rawAmount)) {
    return { ok: false, error: "مبلغ الاستثمار غير صالح" };
  }

  const parsed = createMemoSchema.safeParse({
    title: formData.get("title"),
    content: formData.get("content"),
    type: formData.get("type"),
    recommendation: formData.get("recommendation"),
    risk_level: formData.get("risk_level"),
    neighborhood_id: parseOptionalString(formData.get("neighborhood_id")),
    property_type_id: parseOptionalString(formData.get("property_type_id")),
    expected_roi: rawRoi,
    investment_amount: rawAmount,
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

  // The service-level createMemo only accepts core fields; we also need to
  // persist recommendation / risk_level / expected_roi / investment_amount
  // which live on `investment_memos` but aren't exposed by the CreateMemoInput
  // type. We create via the service for the core insert and then patch the
  // extra columns with a direct update so RLS still enforces org scope.
  let newMemoId: string | null = null;
  try {
    const memo = await createMemo(ctx.orgId, ctx.user.id, {
      title: parsed.data.title,
      content: parsed.data.content,
      type: parsed.data.type,
      neighborhood_id: parsed.data.neighborhood_id ?? undefined,
      property_type_id: parsed.data.property_type_id ?? undefined,
    });
    newMemoId = memo.id;

    // Patch the enum / numeric fields not covered by CreateMemoInput.
    const supabase = await createClient();
    const { error: patchError } = await supabase
      .from("investment_memos")
      .update({
        recommendation: parsed.data.recommendation,
        risk_level: parsed.data.risk_level,
        expected_roi: parsed.data.expected_roi ?? null,
        investment_amount: parsed.data.investment_amount ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", memo.id)
      .eq("organization_id", ctx.orgId);

    if (patchError) {
      console.error(
        "[createMemoAction] failed to patch memo enums:",
        patchError,
      );
      // Non-fatal: memo exists but with nulls in the extra columns.
    }
  } catch (err) {
    console.error("[createMemoAction] createMemo failed:", err);
    return { ok: false, error: "فشل إنشاء المذكرة" };
  }

  revalidatePath("/investment-memos");
  redirect(`/investment-memos/${newMemoId}`);
}
