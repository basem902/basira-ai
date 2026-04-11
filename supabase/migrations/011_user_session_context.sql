-- ============================================================
-- 011_user_session_context.sql
-- Consolidates the per-request middleware lookups (profile + org membership)
-- into a single RPC round-trip. Called from src/lib/supabase/middleware.ts.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_user_session_context(p_user_id uuid)
RETURNS TABLE (
    profile_id        uuid,
    profile_role      text,
    profile_full_name text,
    org_id            uuid,
    org_name          text,
    org_name_ar       text,
    org_slug          text
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.role,
    p.full_name,
    om.organization_id,
    o.name,
    o.name_ar,
    o.slug
  FROM public.profiles p
  LEFT JOIN public.organization_members om ON om.user_id = p.id
  LEFT JOIN public.organizations o         ON o.id = om.organization_id
  WHERE p.id = p_user_id
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_user_session_context(uuid) TO authenticated;
