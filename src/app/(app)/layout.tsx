import { AppShell } from "@/components/layout/app-shell";
import { NotificationBellServer } from "@/components/notifications/notification-bell-server";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShell notificationSlot={<NotificationBellServer />}>
      {children}
    </AppShell>
  );
}
