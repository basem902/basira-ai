"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bell, Check, AlertTriangle, TrendingUp, Activity } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export interface NotificationBellItem {
  id: string;
  alert_name: string;
  alert_type: string;
  title: string | null;
  message: string | null;
  is_read: boolean;
  triggered_at: string;
}

interface Props {
  initialNotifications: NotificationBellItem[];
  initialUnreadCount: number;
  markReadAction: (id: string) => Promise<{ ok: boolean }>;
  markAllReadAction: () => Promise<{ ok: boolean }>;
}

export function NotificationBell({
  initialNotifications,
  initialUnreadCount,
  markReadAction,
  markAllReadAction,
}: Props) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] =
    useState<NotificationBellItem[]>(initialNotifications);
  const [unreadCount, setUnreadCount] = useState<number>(initialUnreadCount);
  const [pending, startTransition] = useTransition();

  function handleMarkRead(id: string) {
    startTransition(async () => {
      const res = await markReadAction(id);
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } else {
        toast.error("فشل تحديد الإشعار كمقروء");
      }
    });
  }

  function handleMarkAllRead() {
    startTransition(async () => {
      const res = await markAllReadAction();
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        setUnreadCount(0);
        toast.success("تم تحديد كل الإشعارات كمقروءة");
      } else {
        toast.error("فشل التحديث");
      }
    });
  }

  function iconFor(type: string) {
    if (type.includes("price")) return TrendingUp;
    if (type.includes("risk") || type.includes("score")) return AlertTriangle;
    return Activity;
  }

  function formatRelative(iso: string) {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "الآن";
    if (m < 60) return `منذ ${m} د`;
    const h = Math.floor(m / 60);
    if (h < 24) return `منذ ${h} س`;
    const d = Math.floor(h / 24);
    return `منذ ${d} يوم`;
  }

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => setOpen((v) => !v)}
        aria-label="الإشعارات"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 end-1 h-4 min-w-4 px-1 rounded-full bg-destructive text-[10px] font-bold text-white flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="absolute end-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-lg border bg-popover text-popover-foreground shadow-lg">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h3 className="text-sm font-semibold">الإشعارات</h3>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={pending}
                  className="text-xs text-primary hover:underline disabled:opacity-50"
                >
                  تحديد الكل كمقروء
                </button>
              )}
            </div>
            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  لا توجد إشعارات حالياً
                </div>
              ) : (
                <ul className="divide-y">
                  {notifications.map((n) => {
                    const Icon = iconFor(n.alert_type);
                    return (
                      <li
                        key={n.id}
                        className={`flex gap-3 px-4 py-3 ${
                          n.is_read ? "" : "bg-primary/5"
                        }`}
                      >
                        <Icon className="h-5 w-5 shrink-0 text-muted-foreground mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {n.alert_name}
                          </p>
                          {n.message && (
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                              {n.message}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatRelative(n.triggered_at)}
                          </p>
                        </div>
                        {!n.is_read && (
                          <button
                            type="button"
                            onClick={() => handleMarkRead(n.id)}
                            disabled={pending}
                            className="shrink-0 text-muted-foreground hover:text-primary disabled:opacity-50"
                            aria-label="تحديد كمقروء"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="border-t px-4 py-2 text-center">
              <Link
                href="/watchtower"
                className="text-xs text-primary hover:underline"
                onClick={() => setOpen(false)}
              >
                عرض كل التنبيهات
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
