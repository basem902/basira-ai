CREATE TABLE IF NOT EXISTS public.audit_log (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    event_type text NOT NULL,
    event_data jsonb DEFAULT '{}',
    ip_address text,
    user_agent text,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON public.audit_log(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_event_type ON public.audit_log(event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_org_id ON public.audit_log(organization_id, created_at DESC);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
-- Only admins can read audit logs (writes go through SECURITY DEFINER function below)
CREATE POLICY audit_log_admin_read ON public.audit_log FOR SELECT
    USING (
      EXISTS (
        SELECT 1 FROM public.organization_members om
        WHERE om.user_id = auth.uid()
          AND om.organization_id = audit_log.organization_id
          AND om.role IN ('owner','admin')
      )
    );

-- SECURITY DEFINER writer so server actions can write audit entries
-- without granting broad INSERT permission
CREATE OR REPLACE FUNCTION public.write_audit_log(
    p_user_id uuid,
    p_org_id uuid,
    p_event_type text,
    p_event_data jsonb DEFAULT '{}'::jsonb,
    p_ip_address text DEFAULT NULL,
    p_user_agent text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    v_id uuid;
BEGIN
    INSERT INTO public.audit_log (organization_id, user_id, event_type, event_data, ip_address, user_agent)
    VALUES (p_org_id, p_user_id, p_event_type, p_event_data, p_ip_address, p_user_agent)
    RETURNING id INTO v_id;
    RETURN v_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.write_audit_log(uuid, uuid, text, jsonb, text, text) TO authenticated;
