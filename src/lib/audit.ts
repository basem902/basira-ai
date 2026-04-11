import { createClient } from "@/lib/supabase/server";

export type AuditEvent =
  | "sign_in_success"
  | "sign_in_failure"
  | "sign_up"
  | "sign_out"
  | "password_reset_requested"
  | "password_updated"
  | "profile_updated"
  | "rate_limit_blocked";

export interface AuditParams {
  userId: string | null;
  orgId?: string | null;
  event: AuditEvent;
  data?: Record<string, unknown>;
  ip?: string | null;
  userAgent?: string | null;
}

export async function writeAudit(params: AuditParams): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.rpc("write_audit_log", {
      p_user_id: params.userId,
      p_org_id: params.orgId ?? null,
      p_event_type: params.event,
      p_event_data: params.data ?? {},
      p_ip_address: params.ip ?? null,
      p_user_agent: params.userAgent ?? null,
    });
  } catch (err) {
    // Never let audit failures break the main flow
    console.error("[audit] write failed:", err);
  }
}
