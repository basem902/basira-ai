import { NotificationBell } from "./notification-bell";
import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/services/notifications.service";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/services/auth.service";

/**
 * مُغلِّف خادم لجرس الإشعارات — يجلب أحدث أحداث التنبيهات
 * ويمرّر Server Actions إلى مكوّن العميل لتعليمها كمقروءة.
 *
 * في حال لم يكن المستخدم مسجلاً أو لا يملك منظمة، يُعيد null
 * وبالتالي لا يُعرض الجرس في الرأس.
 */
export async function NotificationBellServer() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const org = await getOrgContext(user.id);
    if (!org?.organization_id) return null;

    const [notifications, unreadCount] = await Promise.all([
      getNotifications(org.organization_id, 20),
      getUnreadCount(org.organization_id),
    ]);

    async function markReadAction(id: string) {
      "use server";
      try {
        // إعادة التحقق من الجلسة والمنظمة داخل الـ Server Action
        // لضمان عدم استخدام قيم مُسرَّبة من render سابق.
        const sb = await createClient();
        const {
          data: { user: currentUser },
        } = await sb.auth.getUser();
        if (!currentUser) return { ok: false };
        const currentOrg = await getOrgContext(currentUser.id);
        if (!currentOrg?.organization_id) return { ok: false };
        await markNotificationRead(id, currentOrg.organization_id);
        return { ok: true };
      } catch (err) {
        console.error("[NotificationBellServer] markReadAction failed:", err);
        return { ok: false };
      }
    }

    async function markAllReadAction() {
      "use server";
      try {
        const sb = await createClient();
        const {
          data: { user: currentUser },
        } = await sb.auth.getUser();
        if (!currentUser) return { ok: false };
        const currentOrg = await getOrgContext(currentUser.id);
        if (!currentOrg?.organization_id) return { ok: false };
        await markAllNotificationsRead(currentOrg.organization_id);
        return { ok: true };
      } catch (err) {
        console.error(
          "[NotificationBellServer] markAllReadAction failed:",
          err
        );
        return { ok: false };
      }
    }

    return (
      <NotificationBell
        initialNotifications={notifications}
        initialUnreadCount={unreadCount}
        markReadAction={markReadAction}
        markAllReadAction={markAllReadAction}
      />
    );
  } catch (err) {
    console.error("[NotificationBellServer] failed:", err);
    return null;
  }
}
