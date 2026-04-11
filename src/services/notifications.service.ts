/**
 * Basira AI - Notifications Service
 * خدمة الإشعارات — استرجاع وتعليم أحداث التنبيهات (alert_events)
 *
 * ملاحظة: جدول `alert_events` مرتبط بجدول `alerts` عبر FK `alert_id`.
 * نقوم بالفلترة على `organization_id` الخاص بالتنبيه الأم لضمان عزل
 * بيانات المنظمة.
 */

import { createClient } from "@/lib/supabase/server";

export interface NotificationItem {
  id: string;
  alert_name: string;
  alert_type: string;
  title: string | null;
  message: string | null;
  is_read: boolean;
  triggered_at: string;
  neighborhood_id: string | null;
}

/**
 * استرجاع الإشعارات (أحداث التنبيهات) لمنظمة معينة، مرتبة من الأحدث.
 */
export async function getNotifications(
  organizationId: string,
  limit = 20
): Promise<NotificationItem[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("alert_events")
      .select(
        `
        id,
        alert_id,
        data,
        is_read,
        triggered_at,
        alert:alerts!inner (
          name,
          type,
          neighborhood_id,
          organization_id
        )
      `
      )
      .eq("alert.organization_id", organizationId)
      .order("triggered_at", { ascending: false })
      .limit(limit);

    if (error) throw error;

    // Supabase قد تعيد `alert` كمصفوفة في select المتشعب، نُعاملها كما هي.
    return (data ?? []).map((row: Record<string, unknown>) => {
      const rawAlert = (row as { alert?: unknown }).alert;
      const alert = (Array.isArray(rawAlert) ? rawAlert[0] : rawAlert) as
        | {
            name?: string | null;
            type?: string | null;
            neighborhood_id?: string | null;
          }
        | null
        | undefined;

      const d = ((row as { data?: Record<string, unknown> }).data ?? {}) as Record<
        string,
        unknown
      >;

      const title =
        (typeof d.title === "string" ? (d.title as string) : null) ??
        (typeof d.message === "string" ? (d.message as string) : null);
      const message =
        (typeof d.description === "string"
          ? (d.description as string)
          : null) ??
        (typeof d.message_ar === "string" ? (d.message_ar as string) : null);

      return {
        id: String((row as { id: string }).id),
        alert_name: alert?.name ?? "تنبيه",
        alert_type: alert?.type ?? "",
        title,
        message,
        is_read: Boolean((row as { is_read?: boolean }).is_read ?? false),
        triggered_at: String((row as { triggered_at: string }).triggered_at),
        neighborhood_id: alert?.neighborhood_id ?? null,
      } satisfies NotificationItem;
    });
  } catch (err) {
    console.error("[notifications.service] getNotifications failed:", err);
    return [];
  }
}

/**
 * عدد الإشعارات غير المقروءة لمنظمة معينة.
 */
export async function getUnreadCount(organizationId: string): Promise<number> {
  try {
    const supabase = await createClient();
    const { count, error } = await supabase
      .from("alert_events")
      .select("id, alert:alerts!inner(organization_id)", {
        count: "exact",
        head: true,
      })
      .eq("alert.organization_id", organizationId)
      .eq("is_read", false);
    if (error) throw error;
    return count ?? 0;
  } catch (err) {
    console.error("[notifications.service] getUnreadCount failed:", err);
    return 0;
  }
}

/**
 * تعليم إشعار واحد كمقروء بعد التحقق من ملكية المنظمة له.
 */
export async function markNotificationRead(
  id: string,
  organizationId: string
): Promise<void> {
  try {
    const supabase = await createClient();

    // التحقق من أن هذا الإشعار ينتمي فعلاً إلى نفس المنظمة عبر join.
    const { data: ownership, error: ownershipError } = await supabase
      .from("alert_events")
      .select("id, alert:alerts!inner(organization_id)")
      .eq("id", id)
      .eq("alert.organization_id", organizationId)
      .maybeSingle();

    if (ownershipError) throw ownershipError;
    if (!ownership) throw new Error("Notification not found");

    const { error } = await supabase
      .from("alert_events")
      .update({ is_read: true })
      .eq("id", id);
    if (error) throw error;
  } catch (err) {
    console.error("[notifications.service] markNotificationRead failed:", err);
    throw err;
  }
}

/**
 * تعليم جميع الإشعارات غير المقروءة في منظمة كمقروءة.
 */
export async function markAllNotificationsRead(
  organizationId: string
): Promise<void> {
  try {
    const supabase = await createClient();

    // نجلب المعرّفات أولاً عبر join على المنظمة ثم نحدّث دفعة واحدة.
    const { data: unread, error: fetchError } = await supabase
      .from("alert_events")
      .select("id, alert:alerts!inner(organization_id)")
      .eq("alert.organization_id", organizationId)
      .eq("is_read", false);

    if (fetchError) throw fetchError;

    const ids = (unread ?? []).map((r: { id: string }) => r.id);
    if (ids.length === 0) return;

    const { error } = await supabase
      .from("alert_events")
      .update({ is_read: true })
      .in("id", ids);
    if (error) throw error;
  } catch (err) {
    console.error(
      "[notifications.service] markAllNotificationsRead failed:",
      err
    );
    throw err;
  }
}
