-- ============================================================
-- 009_fix_schema_drift.sql
-- Idempotent top-up migration to close any remaining schema drift
-- between the SQL schema, the TypeScript types, and the services.
--
-- This migration is intentionally safe to re-run:
--  * every ADD COLUMN uses IF NOT EXISTS
--  * every RENAME is guarded with a DO block that checks pg_attribute
--  * every policy is dropped before being recreated
--
-- Requested in the "Schema Drift Fix" / "RLS Gap" task.
-- ============================================================

-- ============================================================
-- 1. reports — description, metadata, published_at
-- ============================================================
ALTER TABLE public.reports
    ADD COLUMN IF NOT EXISTS description  text,
    ADD COLUMN IF NOT EXISTS metadata     jsonb,
    ADD COLUMN IF NOT EXISTS published_at timestamptz;

-- ============================================================
-- 2. report_sections — ensure sort_order exists
--    (rename order_index → sort_order only if not already done)
-- ============================================================
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name   = 'report_sections'
          AND column_name  = 'order_index'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name   = 'report_sections'
          AND column_name  = 'sort_order'
    ) THEN
        ALTER TABLE public.report_sections RENAME COLUMN order_index TO sort_order;
    END IF;
END $$;

ALTER TABLE public.report_sections
    ADD COLUMN IF NOT EXISTS sort_order  integer NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS updated_at  timestamptz NOT NULL DEFAULT now();

-- ============================================================
-- 3. investment_memos — property_type_id, financial_data, metadata
-- ============================================================
ALTER TABLE public.investment_memos
    ADD COLUMN IF NOT EXISTS property_type_id uuid
        REFERENCES public.property_types ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS financial_data   jsonb DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS metadata         jsonb DEFAULT '{}'::jsonb;

-- ============================================================
-- 4. land_assessments — output_data (rename result_data if needed)
-- ============================================================
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name   = 'land_assessments'
          AND column_name  = 'result_data'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name   = 'land_assessments'
          AND column_name  = 'output_data'
    ) THEN
        ALTER TABLE public.land_assessments RENAME COLUMN result_data TO output_data;
    END IF;
END $$;

ALTER TABLE public.land_assessments
    ADD COLUMN IF NOT EXISTS output_data jsonb DEFAULT '{}'::jsonb;

-- ============================================================
-- 5. watchlist_items — ensure column is named `note` (singular),
--    matching the TypeScript type and service code.
-- ============================================================
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name   = 'watchlist_items'
          AND column_name  = 'notes'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name   = 'watchlist_items'
          AND column_name  = 'note'
    ) THEN
        ALTER TABLE public.watchlist_items RENAME COLUMN notes TO note;
    END IF;
END $$;

ALTER TABLE public.watchlist_items
    ADD COLUMN IF NOT EXISTS note text;

-- ============================================================
-- 6. alerts — created_by
-- ============================================================
ALTER TABLE public.alerts
    ADD COLUMN IF NOT EXISTS created_by uuid
        REFERENCES public.profiles ON DELETE SET NULL;

-- ============================================================
-- 7. neighborhood_dna_profile(s) — summary / strengths / weaknesses
--    / lifestyle / outlook
--
-- The table is named `neighborhood_dna_profiles` in 004_features.sql
-- but the task description uses the singular form. Support both.
-- ============================================================
DO $$
DECLARE
    dna_table text;
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name   = 'neighborhood_dna_profiles'
    ) THEN
        dna_table := 'neighborhood_dna_profiles';
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name   = 'neighborhood_dna_profile'
    ) THEN
        dna_table := 'neighborhood_dna_profile';
    ELSE
        dna_table := NULL;
    END IF;

    IF dna_table IS NOT NULL THEN
        -- Types match what 008_schema_sync.sql established:
        --   lifestyle / outlook  → jsonb
        --   summary              → text
        --   strengths/weaknesses → text[]
        EXECUTE format(
            'ALTER TABLE public.%I
               ADD COLUMN IF NOT EXISTS summary    text,
               ADD COLUMN IF NOT EXISTS strengths  text[],
               ADD COLUMN IF NOT EXISTS weaknesses text[],
               ADD COLUMN IF NOT EXISTS lifestyle  jsonb DEFAULT ''{}''::jsonb,
               ADD COLUMN IF NOT EXISTS outlook    jsonb DEFAULT ''{}''::jsonb',
            dna_table
        );
    END IF;
END $$;

-- ============================================================
-- 8. RLS gap: make sure alert_events has a DELETE policy.
--    Re-create it idempotently. Only org admins can delete
--    their own org's alert events.
-- ============================================================
ALTER TABLE public.alert_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS alert_events_delete ON public.alert_events;

CREATE POLICY alert_events_delete ON public.alert_events
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- Done
-- ============================================================
