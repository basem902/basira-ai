-- ============================================================
-- 008_schema_sync.sql
-- Sync database schema with TypeScript types and services
--
-- Fixes ALL mismatches between SQL ↔ TS ↔ Services
-- ============================================================

-- ============================================================
-- 1. alerts — align with TypeScript Alert type
--    SQL had: alert_type, is_active (no created_by, neighborhood_id, updated_at)
--    TS expects: type, status, created_by, neighborhood_id, updated_at
-- ============================================================
ALTER TABLE public.alerts RENAME COLUMN alert_type TO type;

ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS status text
    NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'expired'));

ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS created_by uuid
    REFERENCES public.profiles ON DELETE SET NULL;

ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS neighborhood_id uuid
    REFERENCES public.neighborhoods ON DELETE SET NULL;

ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS updated_at timestamptz
    NOT NULL DEFAULT now();

-- Migrate is_active → status
UPDATE public.alerts SET status = CASE
    WHEN is_active = true THEN 'active'
    ELSE 'paused'
END;

ALTER TABLE public.alerts DROP COLUMN IF EXISTS is_active;

-- Add updated_at trigger
CREATE TRIGGER alerts_updated_at
    BEFORE UPDATE ON public.alerts
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_alerts_neighborhood_id ON public.alerts (neighborhood_id);
CREATE INDEX IF NOT EXISTS idx_alerts_created_by      ON public.alerts (created_by);
CREATE INDEX IF NOT EXISTS idx_alerts_status          ON public.alerts (status);

-- ============================================================
-- 2. reports — add missing columns TS/services expect
-- ============================================================
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS neighborhood_id uuid
    REFERENCES public.neighborhoods ON DELETE SET NULL;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT NULL;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS published_at timestamptz DEFAULT NULL;

-- Relax status CHECK to allow more values
ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS reports_status_check;
ALTER TABLE public.reports ADD CONSTRAINT reports_status_check
    CHECK (status IN ('draft', 'in_progress', 'completed', 'published', 'archived'));

CREATE INDEX IF NOT EXISTS idx_reports_neighborhood_id ON public.reports (neighborhood_id);

-- ============================================================
-- 3. report_sections — rename order_index → sort_order, add updated_at
-- ============================================================
ALTER TABLE public.report_sections RENAME COLUMN order_index TO sort_order;
ALTER TABLE public.report_sections ADD COLUMN IF NOT EXISTS updated_at timestamptz
    NOT NULL DEFAULT now();

-- ============================================================
-- 4. investment_memos — add missing columns TS expects
-- ============================================================
ALTER TABLE public.investment_memos ADD COLUMN IF NOT EXISTS type text
    DEFAULT 'general'
    CHECK (type IN ('acquisition', 'development', 'disposition', 'general'));

ALTER TABLE public.investment_memos ADD COLUMN IF NOT EXISTS property_type_id uuid
    REFERENCES public.property_types ON DELETE SET NULL;

ALTER TABLE public.investment_memos ADD COLUMN IF NOT EXISTS financial_data jsonb DEFAULT NULL;

ALTER TABLE public.investment_memos ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT NULL;

-- Relax status CHECK to allow more values
ALTER TABLE public.investment_memos DROP CONSTRAINT IF EXISTS investment_memos_status_check;
ALTER TABLE public.investment_memos ADD CONSTRAINT investment_memos_status_check
    CHECK (status IN ('draft', 'in_review', 'approved', 'rejected', 'published', 'archived'));

CREATE INDEX IF NOT EXISTS idx_investment_memos_property_type ON public.investment_memos (property_type_id);

-- ============================================================
-- 5. land_assessments — add missing columns, rename result_data
-- ============================================================
ALTER TABLE public.land_assessments ADD COLUMN IF NOT EXISTS asking_price numeric(15,2);
ALTER TABLE public.land_assessments ADD COLUMN IF NOT EXISTS property_type_id uuid
    REFERENCES public.property_types ON DELETE SET NULL;
ALTER TABLE public.land_assessments ADD COLUMN IF NOT EXISTS status text
    NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'completed', 'failed'));
ALTER TABLE public.land_assessments ADD COLUMN IF NOT EXISTS updated_at timestamptz
    NOT NULL DEFAULT now();

-- Rename result_data → output_data to match TS
ALTER TABLE public.land_assessments RENAME COLUMN result_data TO output_data;

CREATE TRIGGER land_assessments_updated_at
    BEFORE UPDATE ON public.land_assessments
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- 6. scenario_simulations — rename parameters, add missing
-- ============================================================
ALTER TABLE public.scenario_simulations RENAME COLUMN parameters TO scenario_params;

ALTER TABLE public.scenario_simulations ADD COLUMN IF NOT EXISTS property_type_id uuid
    REFERENCES public.property_types ON DELETE SET NULL;
ALTER TABLE public.scenario_simulations ADD COLUMN IF NOT EXISTS updated_at timestamptz
    NOT NULL DEFAULT now();

CREATE TRIGGER scenario_simulations_updated_at
    BEFORE UPDATE ON public.scenario_simulations
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- 7. watchlists — rename user_id → created_by
-- ============================================================
ALTER TABLE public.watchlists RENAME COLUMN user_id TO created_by;

-- ============================================================
-- 8. watchlist_items — rename notes → note, add property_type_id
-- ============================================================
ALTER TABLE public.watchlist_items RENAME COLUMN notes TO note;
ALTER TABLE public.watchlist_items ADD COLUMN IF NOT EXISTS property_type_id uuid
    REFERENCES public.property_types ON DELETE SET NULL;

-- ============================================================
-- 9. neighborhood_dna_profiles — add missing TS columns
-- ============================================================
ALTER TABLE public.neighborhood_dna_profiles ADD COLUMN IF NOT EXISTS lifestyle jsonb DEFAULT '{}';
ALTER TABLE public.neighborhood_dna_profiles ADD COLUMN IF NOT EXISTS outlook jsonb DEFAULT '{}';
ALTER TABLE public.neighborhood_dna_profiles ADD COLUMN IF NOT EXISTS summary text;
ALTER TABLE public.neighborhood_dna_profiles ADD COLUMN IF NOT EXISTS strengths text[];
ALTER TABLE public.neighborhood_dna_profiles ADD COLUMN IF NOT EXISTS weaknesses text[];

-- ============================================================
-- 10. generated_insights — add created_by if missing
--     (it exists in SQL but was missing in TS — TS will be updated)
-- ============================================================
-- No SQL change needed, just TS update

-- ============================================================
-- 11. Fix RLS: allow self-enrollment during onboarding
-- ============================================================
DROP POLICY IF EXISTS org_members_insert ON public.organization_members;

CREATE POLICY org_members_insert ON public.organization_members
    FOR INSERT WITH CHECK (
        -- Case 1: Existing owner/admin can add members
        (
            organization_id IN (SELECT public.user_org_ids(auth.uid()))
            AND public.user_org_role(auth.uid(), organization_id) IN ('owner', 'admin')
        )
        OR
        -- Case 2: Self-enrollment as first owner during onboarding
        (
            user_id = auth.uid()
            AND role = 'owner'
            AND NOT EXISTS (
                SELECT 1 FROM public.organization_members om
                WHERE om.organization_id = organization_members.organization_id
            )
        )
    );

-- ============================================================
-- 12. Update RLS policies that reference renamed columns
-- ============================================================

-- watchlists: user_id was renamed to created_by
DROP POLICY IF EXISTS watchlists_insert ON public.watchlists;
CREATE POLICY watchlists_insert ON public.watchlists
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND created_by = auth.uid()
    );

DROP POLICY IF EXISTS watchlists_update ON public.watchlists;
CREATE POLICY watchlists_update ON public.watchlists
    FOR UPDATE USING (created_by = auth.uid())
    WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS watchlists_delete ON public.watchlists;
CREATE POLICY watchlists_delete ON public.watchlists
    FOR DELETE USING (created_by = auth.uid());

-- watchlist_items: policies reference watchlists.user_id → now created_by
DROP POLICY IF EXISTS watchlist_items_insert ON public.watchlist_items;
CREATE POLICY watchlist_items_insert ON public.watchlist_items
    FOR INSERT WITH CHECK (
        watchlist_id IN (
            SELECT id FROM public.watchlists
            WHERE created_by = auth.uid()
        )
    );

DROP POLICY IF EXISTS watchlist_items_update ON public.watchlist_items;
CREATE POLICY watchlist_items_update ON public.watchlist_items
    FOR UPDATE USING (
        watchlist_id IN (
            SELECT id FROM public.watchlists
            WHERE created_by = auth.uid()
        )
    )
    WITH CHECK (
        watchlist_id IN (
            SELECT id FROM public.watchlists
            WHERE created_by = auth.uid()
        )
    );

DROP POLICY IF EXISTS watchlist_items_delete ON public.watchlist_items;
CREATE POLICY watchlist_items_delete ON public.watchlist_items
    FOR DELETE USING (
        watchlist_id IN (
            SELECT id FROM public.watchlists
            WHERE created_by = auth.uid()
        )
    );

-- alerts: is_active index was dropped, add status index
DROP INDEX IF EXISTS idx_alerts_is_active;

-- ============================================================
-- 13. Signals: ensure description_ar column name consistency
--     SQL has description + description_ar
--     TS has only description
--     Keep both in SQL, update TS to have description_ar
-- ============================================================
-- No SQL change needed, just TS update

-- ============================================================
-- Done — all schemas now aligned with TypeScript types
-- ============================================================
