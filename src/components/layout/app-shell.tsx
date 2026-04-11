"use client";

import { Sidebar } from "./sidebar";
import { Header } from "./header";

interface AppShellProps {
  children: React.ReactNode;
  /**
   * جرس الإشعارات المُرسَل من طبقة الخادم — نمرّره عبر الخصائص
   * لأن `AppShell` مكوّن عميل ولا يمكنه استيراد مكوّنات خادم.
   */
  notificationSlot?: React.ReactNode;
}

export function AppShell({ children, notificationSlot }: AppShellProps) {
  return (
    <div className="grid min-h-screen w-full lg:grid-cols-[256px_1fr]">
      <Sidebar />
      <div className="flex flex-col">
        <Header notificationSlot={notificationSlot} />
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 h-full">
          {children}
        </main>
      </div>
    </div>
  );
}
