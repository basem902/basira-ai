"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import type { OrgMemberRole } from "@/types/database";

// ============================================================================
// Allowed roles — must stay in sync with types/database.ts
// ============================================================================

const ALLOWED_ROLES = ["owner", "admin", "member"] as const satisfies readonly OrgMemberRole[];

// ============================================================================
// Schemas
// ============================================================================

const changeRoleSchema = z.object({
  memberId: z.string().uuid({ message: "معرف العضو غير صالح" }),
  newRole: z.enum(ALLOWED_ROLES, { message: "الدور المحدد غير صالح" }),
});

const removeMemberSchema = z.object({
  memberId: z.string().uuid({ message: "معرف العضو غير صالح" }),
});

// ============================================================================
// Helpers
// ============================================================================

type Actor = {
  userId: string;
  orgId: string;
  role: OrgMemberRole;
};

/**
 * Resolve the current actor and verify they belong to an organization.
 * Returns the actor with their effective org role, or an error object.
 */
async function getActor(): Promise<
  { ok: true; actor: Actor } | { ok: false; error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "غير مصرح" };
  }

  const { data: membership, error } = await supabase
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[settings/_actions] actor lookup failed:", error);
    return { ok: false, error: "تعذّر تحديد العضوية" };
  }
  if (!membership) {
    return { ok: false, error: "لا توجد عضوية في منظمة" };
  }

  return {
    ok: true,
    actor: {
      userId: user.id,
      orgId: membership.organization_id as string,
      role: membership.role as OrgMemberRole,
    },
  };
}

function canManageMembers(role: OrgMemberRole): boolean {
  return role === "owner" || role === "admin";
}

/**
 * Guard: prevent demoting / removing the last owner of an organization.
 * Returns true if the candidate member is the last owner in the org.
 */
async function isLastOwner(
  memberId: string,
  orgId: string,
): Promise<boolean> {
  const supabase = await createClient();

  const { data: target } = await supabase
    .from("organization_members")
    .select("id, role")
    .eq("id", memberId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!target || (target.role as OrgMemberRole) !== "owner") return false;

  const { count } = await supabase
    .from("organization_members")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId)
    .eq("role", "owner");

  return (count ?? 0) <= 1;
}

// ============================================================================
// Actions
// ============================================================================

/**
 * تغيير دور عضو في المنظمة
 * - يتطلب صلاحيات owner/admin
 * - لا يسمح بتخفيض آخر مالك
 */
export async function changeMemberRoleAction(
  memberId: string,
  newRole: string,
): Promise<{ ok: boolean; error?: string }> {
  const parsed = changeRoleSchema.safeParse({ memberId, newRole });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة",
    };
  }

  const actorResult = await getActor();
  if (!actorResult.ok) {
    return { ok: false, error: actorResult.error };
  }
  const { actor } = actorResult;

  if (!canManageMembers(actor.role)) {
    return { ok: false, error: "صلاحيات غير كافية" };
  }

  // Prevent demoting the last owner (owner → anything else).
  if (parsed.data.newRole !== "owner") {
    const lastOwner = await isLastOwner(parsed.data.memberId, actor.orgId);
    if (lastOwner) {
      return {
        ok: false,
        error: "لا يمكن تخفيض آخر مالك في المنظمة",
      };
    }
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("organization_members")
    .update({ role: parsed.data.newRole })
    .eq("id", parsed.data.memberId)
    .eq("organization_id", actor.orgId);

  if (error) {
    console.error("[changeMemberRoleAction] failed:", error);
    return { ok: false, error: "فشل تغيير الدور" };
  }

  revalidatePath("/settings");
  return { ok: true };
}

/**
 * إزالة عضو من المنظمة
 * - يتطلب صلاحيات owner/admin
 * - لا يسمح بإزالة آخر مالك
 */
export async function removeMemberAction(
  memberId: string,
): Promise<{ ok: boolean; error?: string }> {
  const parsed = removeMemberSchema.safeParse({ memberId });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة",
    };
  }

  const actorResult = await getActor();
  if (!actorResult.ok) {
    return { ok: false, error: actorResult.error };
  }
  const { actor } = actorResult;

  if (!canManageMembers(actor.role)) {
    return { ok: false, error: "صلاحيات غير كافية" };
  }

  const lastOwner = await isLastOwner(parsed.data.memberId, actor.orgId);
  if (lastOwner) {
    return {
      ok: false,
      error: "لا يمكن إزالة آخر مالك في المنظمة",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("organization_members")
    .delete()
    .eq("id", parsed.data.memberId)
    .eq("organization_id", actor.orgId);

  if (error) {
    console.error("[removeMemberAction] failed:", error);
    return { ok: false, error: "فشل إزالة العضو" };
  }

  revalidatePath("/settings");
  return { ok: true };
}
