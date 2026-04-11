"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  changeMemberRoleAction,
  removeMemberAction,
} from "@/app/(app)/settings/_actions";

// ----------------------------------------------------------------------------
// Types & constants
// ----------------------------------------------------------------------------

type OrgRole = "owner" | "admin" | "member";

const ROLE_LABELS: Record<OrgRole, string> = {
  owner: "مالك",
  admin: "مدير",
  member: "عضو",
};

const ROLE_BADGE_CLASS: Record<OrgRole, string> = {
  owner: "bg-primary/10 text-primary",
  admin: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  member: "bg-muted text-muted-foreground",
};

export interface MemberRow {
  id: string;
  userId: string;
  role: OrgRole;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  createdAt: string | null;
}

interface Props {
  members: MemberRow[];
  /** Does the viewer have owner/admin privileges? */
  canManage: boolean;
  /** Viewer's own user id — prevents them from changing their own role via UI */
  currentUserId: string;
}

// ----------------------------------------------------------------------------
// Component
// ----------------------------------------------------------------------------

export function MemberManagement({
  members,
  canManage,
  currentUserId,
}: Props) {
  const [pendingId, setPendingId] = React.useState<string | null>(null);

  if (members.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        لا يوجد أعضاء بعد في هذه المنظمة.
      </p>
    );
  }

  const handleRoleChange = (member: MemberRow, newRole: OrgRole) => {
    if (newRole === member.role) return;
    setPendingId(member.id);
    void (async () => {
      const result = await changeMemberRoleAction(member.id, newRole);
      if (result.ok) {
        toast.success("تم تحديث الدور");
      } else {
        toast.error(result.error ?? "تعذّر تحديث الدور");
      }
      setPendingId(null);
    })();
  };

  const handleRemove = (member: MemberRow) => {
    if (member.userId === currentUserId) {
      toast.error("لا يمكنك إزالة نفسك");
      return;
    }
    const confirmed =
      typeof window !== "undefined"
        ? window.confirm(
            `هل أنت متأكد من إزالة ${member.fullName ?? member.email ?? "هذا العضو"} من المنظمة؟`,
          )
        : true;
    if (!confirmed) return;

    setPendingId(member.id);
    void (async () => {
      const result = await removeMemberAction(member.id);
      if (result.ok) {
        toast.success("تمت إزالة العضو");
      } else {
        toast.error(result.error ?? "فشل إزالة العضو");
      }
      setPendingId(null);
    })();
  };

  return (
    <div className="divide-y rounded-lg border bg-background/50">
      {members.map((member) => {
        const isSelf = member.userId === currentUserId;
        const isPending = pendingId === member.id;
        const displayName = member.fullName ?? "بدون اسم";
        const initials =
          displayName
            .split(" ")
            .map((part) => part.charAt(0))
            .filter(Boolean)
            .slice(0, 2)
            .join("")
            .toUpperCase() || "?";

        return (
          <div
            key={member.id}
            className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Avatar>
                {member.avatarUrl && (
                  <AvatarImage src={member.avatarUrl} alt={displayName} />
                )}
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col">
                <span className="text-sm font-medium truncate">
                  {displayName}
                  {isSelf && (
                    <span className="mr-1 text-xs text-muted-foreground">
                      (أنت)
                    </span>
                  )}
                </span>
                {member.email && (
                  <span className="text-xs text-muted-foreground truncate dir-ltr text-left">
                    {member.email}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {canManage && !isSelf && member.role !== "owner" ? (
                <Select
                  value={member.role}
                  onValueChange={(v) =>
                    handleRoleChange(member, v as OrgRole)
                  }
                  disabled={isPending}
                >
                  <SelectTrigger size="sm" className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">
                      {ROLE_LABELS.admin}
                    </SelectItem>
                    <SelectItem value="member">
                      {ROLE_LABELS.member}
                    </SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Badge className={ROLE_BADGE_CLASS[member.role]}>
                  {ROLE_LABELS[member.role]}
                </Badge>
              )}

              {canManage && !isSelf && member.role !== "owner" && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  type="button"
                  disabled={isPending}
                  onClick={() => handleRemove(member)}
                  aria-label="إزالة العضو"
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4 text-destructive" />
                  )}
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
