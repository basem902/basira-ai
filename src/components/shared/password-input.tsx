"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface PasswordInputProps
  extends Omit<React.ComponentProps<typeof Input>, "type"> {
  /** Override the default eye icon size */
  iconSize?: number;
}

/**
 * حقل كلمة المرور مع زر إظهار/إخفاء (عين)
 * يُستخدم في: login, signup, reset-password
 */
export function PasswordInput({
  className,
  iconSize = 18,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        type={visible ? "text" : "password"}
        className={cn("dir-ltr text-left pe-10", className)}
        {...props}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setVisible((v) => !v)}
        className="absolute top-1/2 end-3 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
      >
        {visible ? (
          <EyeOff size={iconSize} />
        ) : (
          <Eye size={iconSize} />
        )}
      </button>
    </div>
  );
}
