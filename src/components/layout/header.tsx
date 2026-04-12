"use client";

import { Search, User, Settings, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "./theme-toggle";
import { MobileNav } from "./mobile-nav";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import Link from "next/link";
import { signOutAction } from "@/app/auth/actions";

interface HeaderProps {
  /**
   * جرس الإشعارات كـ React node يُمرَّر من طبقة الخادم
   * (`layout.tsx`) لأن `Header` مكوّن عميل ولا يمكنه استيراد
   * مكوّنات خادم مباشرة.
   */
  notificationSlot?: React.ReactNode;
}

export function Header({ notificationSlot }: HeaderProps) {
  return (
    <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
      <MobileNav />
      <div className="w-full flex-1 hidden sm:block">
        <form>
          <div className="relative max-w-md">
            <Search className="absolute start-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="البحث العقاري..."
              className="w-full appearance-none bg-background pe-8 shadow-none ps-9 min-w-8"
            />
          </div>
        </form>
      </div>
      <ThemeToggle />
      {notificationSlot}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon" className="rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarFallback>أ</AvatarFallback>
              </Avatar>
              <span className="sr-only">قائمة المستخدم</span>
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuLabel>حسابي</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem render={<Link href="/profile" />}>
            <User className="h-4 w-4 me-2" />
            الملف الشخصي
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href="/settings" />}>
            <Settings className="h-4 w-4 me-2" />
            الإعدادات
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => signOutAction()}
          >
            <LogOut className="h-4 w-4 me-2" />
            تسجيل الخروج
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
