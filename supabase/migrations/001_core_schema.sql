-- ============================================================
-- 001_core_schema.sql
-- Core identity and multi-tenancy tables for Basira AI
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

-- ============================================================
-- profiles — user profiles linked to Supabase Auth
-- ============================================================
CREATE TABLE public.profiles (
    id            uuid        PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
    email         text        NOT NULL,
    full_name     text,
    avatar_url    text,
    role          text        CHECK (role IN ('admin', 'analyst', 'investor', 'developer_client', 'advisory_client')),
    preferred_language text   NOT NULL DEFAULT 'ar',
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.profiles IS 'User profiles, one per auth.users row';

-- ============================================================
-- organizations — multi-tenant organizations
-- ============================================================
CREATE TABLE public.organizations (
    id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    name          text        NOT NULL,
    name_ar       text,
    slug          text        UNIQUE NOT NULL,
    logo_url      text,
    plan          text        NOT NULL DEFAULT 'starter' CHECK (plan IN ('starter', 'professional', 'enterprise')),
    settings      jsonb       NOT NULL DEFAULT '{}',
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.organizations IS 'Multi-tenant organizations';

-- ============================================================
-- organization_members — join table linking users to orgs
-- ============================================================
CREATE TABLE public.organization_members (
    id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id   uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    user_id           uuid        NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
    role              text        NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
    created_at        timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, user_id)
);

COMMENT ON TABLE public.organization_members IS 'Maps users to organizations with membership roles';

-- ============================================================
-- Indexes on foreign keys
-- ============================================================
CREATE INDEX idx_organization_members_org_id   ON public.organization_members (organization_id);
CREATE INDEX idx_organization_members_user_id  ON public.organization_members (user_id);
CREATE INDEX idx_profiles_email                ON public.profiles (email);

-- ============================================================
-- Helper function: user_org_ids(uuid) -> SETOF uuid
-- Returns all organization IDs the given user belongs to.
-- Used heavily in RLS policies.
-- ============================================================
CREATE OR REPLACE FUNCTION public.user_org_ids(user_uuid uuid)
RETURNS SETOF uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT organization_id
    FROM public.organization_members
    WHERE user_id = user_uuid;
$$;

COMMENT ON FUNCTION public.user_org_ids IS 'Returns org IDs for a user — used by RLS policies';

-- ============================================================
-- Helper function: get user role within a specific org
-- ============================================================
CREATE OR REPLACE FUNCTION public.user_org_role(user_uuid uuid, org_uuid uuid)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT role
    FROM public.organization_members
    WHERE user_id = user_uuid
      AND organization_id = org_uuid
    LIMIT 1;
$$;

COMMENT ON FUNCTION public.user_org_role IS 'Returns the membership role for a user in a specific org';

-- ============================================================
-- Helper function: get user profile role
-- ============================================================
CREATE OR REPLACE FUNCTION public.user_profile_role(user_uuid uuid)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT role
    FROM public.profiles
    WHERE id = user_uuid
    LIMIT 1;
$$;

COMMENT ON FUNCTION public.user_profile_role IS 'Returns the profile role of a user';

-- ============================================================
-- Trigger: auto-create profile on auth.users INSERT
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
        COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', '')
    );
    RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- Trigger: auto-update updated_at on profiles
-- ============================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER organizations_updated_at
    BEFORE UPDATE ON public.organizations
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();
