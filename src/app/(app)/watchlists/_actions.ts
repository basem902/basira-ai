"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/services/auth.service";
import {
  createWatchlist,
  addItem,
  removeItem,
} from "@/services/watchlists.service";

// ============================================================================
// Schemas
// ============================================================================

const createSchema = z.object({
  name: z
    .string({ message: "الاسم مطلوب" })
    .trim()
    .min(1, { message: "الاسم مطلوب" })
    .max(120, { message: "الاسم طويل جداً" }),
  description: z
    .string()
    .trim()
    .max(500, { message: "الوصف طويل جداً" })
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

// ============================================================================
// Actions
// ============================================================================

/**
 * انشاء قائمة متابعة جديدة — مستدعاة من CreateWatchlistDialog
 */
export async function createWatchlistAction(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const raw = {
    name: formData.get("name"),
    description:
      typeof formData.get("description") === "string" &&
      (formData.get("description") as string).length > 0
        ? (formData.get("description") as string)
        : undefined,
  };

  const parsed = createSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "خطأ في الإدخال",
    };
  }

  const ctx = await getOrgForCurrentUser();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  try {
    await createWatchlist({
      organization_id: ctx.orgId,
      created_by: ctx.user.id,
      name: parsed.data.name,
      description: parsed.data.description,
    });
  } catch (err) {
    console.error("[createWatchlistAction] failed:", err);
    return { ok: false, error: "فشل إنشاء القائمة" };
  }

  revalidatePath("/watchlists");
  return { ok: true };
}

/**
 * اضافة حي الى قائمة متابعة
 */
export async function addNeighborhoodToWatchlistAction(
  watchlistId: string,
  neighborhoodId: string,
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await getOrgForCurrentUser();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }
  try {
    await addItem(watchlistId, ctx.orgId, neighborhoodId);
  } catch (err) {
    console.error("[addNeighborhoodToWatchlistAction] failed:", err);
    return { ok: false, error: "فشل إضافة الحي" };
  }
  revalidatePath("/watchlists");
  revalidatePath(`/watchlists/${watchlistId}`);
  return { ok: true };
}

/**
 * حذف عنصر من قائمة متابعة
 */
export async function removeWatchlistItemAction(
  itemId: string,
  watchlistId: string,
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await getOrgForCurrentUser();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }
  try {
    await removeItem(itemId, ctx.orgId);
  } catch (err) {
    console.error("[removeWatchlistItemAction] failed:", err);
    return { ok: false, error: "فشل حذف العنصر" };
  }
  revalidatePath("/watchlists");
  revalidatePath(`/watchlists/${watchlistId}`);
  return { ok: true };
}
