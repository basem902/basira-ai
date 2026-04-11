-- ============================================================
-- BASIRA-AI — CONSOLIDATED SCHEMA SCRIPT
-- Apply in Supabase SQL Editor (single run)
-- Generated from migrations 001-010
-- ============================================================

BEGIN;


-- ============================================================
-- FILE: 001_core_schema.sql
-- ============================================================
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


-- ============================================================
-- FILE: 002_reference_data.sql
-- ============================================================
-- ============================================================
-- 002_reference_data.sql
-- Reference / lookup tables: cities, districts, neighborhoods,
-- property types, asset classes
-- ============================================================

-- ============================================================
-- cities
-- ============================================================
CREATE TABLE public.cities (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    name        text        NOT NULL,
    name_ar     text        NOT NULL,
    slug        text        UNIQUE NOT NULL,
    country     text        NOT NULL DEFAULT 'SA',
    is_primary  boolean     NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.cities IS 'Saudi Arabian cities';

CREATE INDEX idx_cities_slug       ON public.cities (slug);
CREATE INDEX idx_cities_is_primary ON public.cities (is_primary);

-- ============================================================
-- districts — major districts within a city
-- ============================================================
CREATE TABLE public.districts (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id     uuid        NOT NULL REFERENCES public.cities ON DELETE CASCADE,
    name        text        NOT NULL,
    name_ar     text        NOT NULL,
    slug        text        UNIQUE NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.districts IS 'Major districts within a city';

CREATE INDEX idx_districts_city_id ON public.districts (city_id);
CREATE INDEX idx_districts_slug    ON public.districts (slug);

-- ============================================================
-- neighborhoods — granular areas within districts
-- ============================================================
CREATE TABLE public.neighborhoods (
    id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    district_id     uuid        NOT NULL REFERENCES public.districts ON DELETE CASCADE,
    city_id         uuid        NOT NULL REFERENCES public.cities ON DELETE CASCADE,
    name            text        NOT NULL,
    name_ar         text        NOT NULL,
    slug            text        UNIQUE NOT NULL,
    latitude        numeric(10,7),
    longitude       numeric(10,7),
    description     text,
    description_ar  text,
    created_at      timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.neighborhoods IS 'Neighborhoods / areas within districts';

CREATE INDEX idx_neighborhoods_district_id ON public.neighborhoods (district_id);
CREATE INDEX idx_neighborhoods_city_id     ON public.neighborhoods (city_id);
CREATE INDEX idx_neighborhoods_slug        ON public.neighborhoods (slug);

-- ============================================================
-- property_types
-- ============================================================
CREATE TABLE public.property_types (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    name        text        NOT NULL,
    name_ar     text        NOT NULL,
    slug        text        UNIQUE NOT NULL,
    category    text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.property_types IS 'Types of real-estate property';

CREATE INDEX idx_property_types_slug     ON public.property_types (slug);
CREATE INDEX idx_property_types_category ON public.property_types (category);

-- ============================================================
-- asset_classes
-- ============================================================
CREATE TABLE public.asset_classes (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    name        text        NOT NULL,
    name_ar     text        NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.asset_classes IS 'Real-estate asset classification';


-- ============================================================
-- FILE: 003_market_data.sql
-- ============================================================
-- ============================================================
-- 003_market_data.sql
-- Market transactions, metrics, scores, signals, and phases
-- ============================================================

-- ============================================================
-- market_transactions — individual property transactions
-- ============================================================
CREATE TABLE public.market_transactions (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    neighborhood_id     uuid        NOT NULL REFERENCES public.neighborhoods ON DELETE CASCADE,
    property_type_id    uuid        NOT NULL REFERENCES public.property_types ON DELETE CASCADE,
    organization_id     uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    transaction_date    date        NOT NULL,
    price               numeric(15,2) NOT NULL,
    area_sqm            numeric(12,2) NOT NULL,
    price_per_sqm       numeric(12,2) GENERATED ALWAYS AS (
                            CASE WHEN area_sqm > 0 THEN ROUND(price / area_sqm, 2) ELSE NULL END
                        ) STORED,
    source              text,
    created_at          timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.market_transactions IS 'Individual real-estate transaction records';

CREATE INDEX idx_market_transactions_org_id          ON public.market_transactions (organization_id);
CREATE INDEX idx_market_transactions_neighborhood_id ON public.market_transactions (neighborhood_id);
CREATE INDEX idx_market_transactions_date            ON public.market_transactions (transaction_date);
CREATE INDEX idx_market_transactions_property_type   ON public.market_transactions (property_type_id);

-- ============================================================
-- market_metrics_daily — aggregated daily metrics
-- ============================================================
CREATE TABLE public.market_metrics_daily (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    neighborhood_id     uuid        NOT NULL REFERENCES public.neighborhoods ON DELETE CASCADE,
    property_type_id    uuid        NOT NULL REFERENCES public.property_types ON DELETE CASCADE,
    organization_id     uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    date                date        NOT NULL,
    avg_price           numeric(15,2),
    median_price        numeric(15,2),
    transaction_count   integer     NOT NULL DEFAULT 0,
    volume              numeric(18,2),
    avg_area            numeric(12,2),
    created_at          timestamptz NOT NULL DEFAULT now(),
    UNIQUE (neighborhood_id, property_type_id, organization_id, date)
);

COMMENT ON TABLE public.market_metrics_daily IS 'Aggregated daily market metrics per neighborhood/property-type';

CREATE INDEX idx_market_metrics_org_id          ON public.market_metrics_daily (organization_id);
CREATE INDEX idx_market_metrics_neighborhood_id ON public.market_metrics_daily (neighborhood_id);
CREATE INDEX idx_market_metrics_date            ON public.market_metrics_daily (date);

-- ============================================================
-- area_scores — composite scoring per neighborhood
-- ============================================================
CREATE TABLE public.area_scores (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    neighborhood_id     uuid        NOT NULL REFERENCES public.neighborhoods ON DELETE CASCADE,
    organization_id     uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    overall_score       numeric(5,2),
    opportunity_score   numeric(5,2),
    risk_score          numeric(5,2),
    liquidity_score     numeric(5,2),
    momentum_score      numeric(5,2),
    pricing_confidence  numeric(5,2),
    calculated_at       timestamptz NOT NULL DEFAULT now(),
    created_at          timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.area_scores IS 'Composite area scores calculated by the scoring engine';

CREATE INDEX idx_area_scores_org_id          ON public.area_scores (organization_id);
CREATE INDEX idx_area_scores_neighborhood_id ON public.area_scores (neighborhood_id);

-- ============================================================
-- pricing_signals
-- ============================================================
CREATE TABLE public.pricing_signals (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    neighborhood_id     uuid        NOT NULL REFERENCES public.neighborhoods ON DELETE CASCADE,
    organization_id     uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    signal_type         text        NOT NULL,
    value               numeric(12,4),
    severity            text        CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    description         text,
    description_ar      text,
    created_at          timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.pricing_signals IS 'Pricing anomaly and trend signals per neighborhood';

CREATE INDEX idx_pricing_signals_org_id          ON public.pricing_signals (organization_id);
CREATE INDEX idx_pricing_signals_neighborhood_id ON public.pricing_signals (neighborhood_id);

-- ============================================================
-- risk_signals
-- ============================================================
CREATE TABLE public.risk_signals (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    neighborhood_id     uuid        NOT NULL REFERENCES public.neighborhoods ON DELETE CASCADE,
    organization_id     uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    signal_type         text        NOT NULL,
    value               numeric(12,4),
    severity            text        CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    description         text,
    description_ar      text,
    created_at          timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.risk_signals IS 'Risk signals per neighborhood';

CREATE INDEX idx_risk_signals_org_id          ON public.risk_signals (organization_id);
CREATE INDEX idx_risk_signals_neighborhood_id ON public.risk_signals (neighborhood_id);

-- ============================================================
-- opportunity_signals
-- ============================================================
CREATE TABLE public.opportunity_signals (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    neighborhood_id     uuid        NOT NULL REFERENCES public.neighborhoods ON DELETE CASCADE,
    organization_id     uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    signal_type         text        NOT NULL,
    value               numeric(12,4),
    severity            text        CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    description         text,
    description_ar      text,
    created_at          timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.opportunity_signals IS 'Opportunity signals per neighborhood';

CREATE INDEX idx_opportunity_signals_org_id          ON public.opportunity_signals (organization_id);
CREATE INDEX idx_opportunity_signals_neighborhood_id ON public.opportunity_signals (neighborhood_id);

-- ============================================================
-- area_market_phases — current market phase per area
-- ============================================================
CREATE TABLE public.area_market_phases (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    neighborhood_id     uuid        NOT NULL REFERENCES public.neighborhoods ON DELETE CASCADE,
    organization_id     uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    phase               text        NOT NULL CHECK (phase IN ('rising', 'stable', 'overheated', 'weak', 'early_opportunity')),
    started_at          timestamptz NOT NULL DEFAULT now(),
    confidence          numeric(5,2),
    created_at          timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.area_market_phases IS 'Current market cycle phase per neighborhood';

CREATE INDEX idx_area_market_phases_org_id          ON public.area_market_phases (organization_id);
CREATE INDEX idx_area_market_phases_neighborhood_id ON public.area_market_phases (neighborhood_id);


-- ============================================================
-- FILE: 004_features.sql
-- ============================================================
-- ============================================================
-- 004_features.sql
-- All feature tables: watchlists, alerts, insights, reports,
-- memos, land assessments, simulations, DNA profiles,
-- branding, shared links
-- ============================================================

-- ============================================================
-- watchlists
-- ============================================================
CREATE TABLE public.watchlists (
    id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id   uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    user_id           uuid        NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
    name              text        NOT NULL,
    description       text,
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.watchlists IS 'User-created watchlists of neighborhoods';

CREATE INDEX idx_watchlists_org_id  ON public.watchlists (organization_id);
CREATE INDEX idx_watchlists_user_id ON public.watchlists (user_id);

CREATE TRIGGER watchlists_updated_at
    BEFORE UPDATE ON public.watchlists
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- watchlist_items
-- ============================================================
CREATE TABLE public.watchlist_items (
    id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    watchlist_id      uuid        NOT NULL REFERENCES public.watchlists ON DELETE CASCADE,
    neighborhood_id   uuid        NOT NULL REFERENCES public.neighborhoods ON DELETE CASCADE,
    added_at          timestamptz NOT NULL DEFAULT now(),
    notes             text,
    UNIQUE (watchlist_id, neighborhood_id)
);

COMMENT ON TABLE public.watchlist_items IS 'Individual items in a watchlist';

CREATE INDEX idx_watchlist_items_watchlist_id    ON public.watchlist_items (watchlist_id);
CREATE INDEX idx_watchlist_items_neighborhood_id ON public.watchlist_items (neighborhood_id);

-- ============================================================
-- alerts
-- ============================================================
CREATE TABLE public.alerts (
    id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id   uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    name              text        NOT NULL,
    alert_type        text        NOT NULL,
    conditions        jsonb       NOT NULL DEFAULT '{}',
    is_active         boolean     NOT NULL DEFAULT true,
    created_at        timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.alerts IS 'Alert definitions configured by org admins';

CREATE INDEX idx_alerts_org_id    ON public.alerts (organization_id);
CREATE INDEX idx_alerts_is_active ON public.alerts (is_active);

-- ============================================================
-- alert_events
-- ============================================================
CREATE TABLE public.alert_events (
    id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_id          uuid        NOT NULL REFERENCES public.alerts ON DELETE CASCADE,
    organization_id   uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    triggered_at      timestamptz NOT NULL DEFAULT now(),
    data              jsonb       NOT NULL DEFAULT '{}',
    is_read           boolean     NOT NULL DEFAULT false
);

COMMENT ON TABLE public.alert_events IS 'Events triggered by alert rules';

CREATE INDEX idx_alert_events_org_id   ON public.alert_events (organization_id);
CREATE INDEX idx_alert_events_alert_id ON public.alert_events (alert_id);
CREATE INDEX idx_alert_events_is_read  ON public.alert_events (is_read);

-- ============================================================
-- generated_insights
-- ============================================================
CREATE TABLE public.generated_insights (
    id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id   uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    type              text        NOT NULL CHECK (type IN (
                          'executive_summary',
                          'investment_memo',
                          'neighborhood_diagnosis',
                          'pricing_narrative',
                          'feasibility_summary'
                      )),
    title             text        NOT NULL,
    title_ar          text,
    content           text        NOT NULL,
    content_ar        text,
    data              jsonb       DEFAULT '{}',
    neighborhood_id   uuid        REFERENCES public.neighborhoods ON DELETE SET NULL,
    status            text        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    created_by        uuid        REFERENCES public.profiles ON DELETE SET NULL,
    created_at        timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.generated_insights IS 'AI-generated insights and analyses';

CREATE INDEX idx_generated_insights_org_id          ON public.generated_insights (organization_id);
CREATE INDEX idx_generated_insights_type            ON public.generated_insights (type);
CREATE INDEX idx_generated_insights_neighborhood_id ON public.generated_insights (neighborhood_id);
CREATE INDEX idx_generated_insights_created_by      ON public.generated_insights (created_by);

-- ============================================================
-- report_branding_profiles
-- ============================================================
CREATE TABLE public.report_branding_profiles (
    id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id   uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    name              text        NOT NULL,
    logo_url          text,
    primary_color     text,
    secondary_color   text,
    font_family       text,
    header_text       text,
    footer_text       text,
    created_at        timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.report_branding_profiles IS 'Custom branding profiles for white-label reports';

CREATE INDEX idx_report_branding_profiles_org_id ON public.report_branding_profiles (organization_id);

-- ============================================================
-- reports
-- ============================================================
CREATE TABLE public.reports (
    id                    uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id       uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    title                 text        NOT NULL,
    title_ar              text,
    type                  text        NOT NULL,
    status                text        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    created_by            uuid        NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
    cover_image_url       text,
    branding_profile_id   uuid        REFERENCES public.report_branding_profiles ON DELETE SET NULL,
    created_at            timestamptz NOT NULL DEFAULT now(),
    updated_at            timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.reports IS 'User-generated analytical reports';

CREATE INDEX idx_reports_org_id     ON public.reports (organization_id);
CREATE INDEX idx_reports_created_by ON public.reports (created_by);
CREATE INDEX idx_reports_status     ON public.reports (status);

CREATE TRIGGER reports_updated_at
    BEFORE UPDATE ON public.reports
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- report_sections
-- ============================================================
CREATE TABLE public.report_sections (
    id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id       uuid        NOT NULL REFERENCES public.reports ON DELETE CASCADE,
    title           text        NOT NULL,
    content         text,
    order_index     integer     NOT NULL DEFAULT 0,
    section_type    text        NOT NULL,
    data            jsonb       DEFAULT '{}',
    created_at      timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.report_sections IS 'Ordered sections within a report';

CREATE INDEX idx_report_sections_report_id ON public.report_sections (report_id);

-- ============================================================
-- shared_report_links
-- ============================================================
CREATE TABLE public.shared_report_links (
    id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id         uuid        NOT NULL REFERENCES public.reports ON DELETE CASCADE,
    organization_id   uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    token             text        UNIQUE NOT NULL,
    expires_at        timestamptz,
    is_active         boolean     NOT NULL DEFAULT true,
    view_count        integer     NOT NULL DEFAULT 0,
    created_at        timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.shared_report_links IS 'Public shareable links for reports';

CREATE INDEX idx_shared_report_links_org_id    ON public.shared_report_links (organization_id);
CREATE INDEX idx_shared_report_links_report_id ON public.shared_report_links (report_id);
CREATE INDEX idx_shared_report_links_token     ON public.shared_report_links (token);

-- ============================================================
-- investment_memos
-- ============================================================
CREATE TABLE public.investment_memos (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    neighborhood_id     uuid        NOT NULL REFERENCES public.neighborhoods ON DELETE CASCADE,
    title               text        NOT NULL,
    content             text,
    status              text        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    recommendation      text        CHECK (recommendation IN ('strong_buy', 'buy', 'hold', 'sell', 'strong_sell')),
    risk_level          text        CHECK (risk_level IN ('low', 'medium', 'high', 'very_high')),
    expected_roi        numeric(8,2),
    investment_amount   numeric(15,2),
    created_by          uuid        NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.investment_memos IS 'Investment analysis memos per neighborhood';

CREATE INDEX idx_investment_memos_org_id          ON public.investment_memos (organization_id);
CREATE INDEX idx_investment_memos_neighborhood_id ON public.investment_memos (neighborhood_id);
CREATE INDEX idx_investment_memos_created_by      ON public.investment_memos (created_by);

CREATE TRIGGER investment_memos_updated_at
    BEFORE UPDATE ON public.investment_memos
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- land_assessments
-- ============================================================
CREATE TABLE public.land_assessments (
    id                      uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id         uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    neighborhood_id         uuid        REFERENCES public.neighborhoods ON DELETE SET NULL,
    title                   text        NOT NULL,
    location_description    text,
    area_sqm                numeric(12,2),
    zoning_type             text,
    input_data              jsonb       DEFAULT '{}',
    result_data             jsonb       DEFAULT '{}',
    feasibility_score       numeric(5,2),
    created_by              uuid        NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
    created_at              timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.land_assessments IS 'Land acquisition feasibility assessments';

CREATE INDEX idx_land_assessments_org_id          ON public.land_assessments (organization_id);
CREATE INDEX idx_land_assessments_neighborhood_id ON public.land_assessments (neighborhood_id);
CREATE INDEX idx_land_assessments_created_by      ON public.land_assessments (created_by);

-- ============================================================
-- scenario_simulations
-- ============================================================
CREATE TABLE public.scenario_simulations (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    neighborhood_id     uuid        REFERENCES public.neighborhoods ON DELETE SET NULL,
    title               text        NOT NULL,
    scenario_type       text        NOT NULL,
    parameters          jsonb       NOT NULL DEFAULT '{}',
    results             jsonb       DEFAULT '{}',
    created_by          uuid        NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
    created_at          timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.scenario_simulations IS 'What-if scenario simulation runs';

CREATE INDEX idx_scenario_simulations_org_id          ON public.scenario_simulations (organization_id);
CREATE INDEX idx_scenario_simulations_neighborhood_id ON public.scenario_simulations (neighborhood_id);
CREATE INDEX idx_scenario_simulations_created_by      ON public.scenario_simulations (created_by);

-- ============================================================
-- neighborhood_dna_profiles
-- ============================================================
CREATE TABLE public.neighborhood_dna_profiles (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    neighborhood_id     uuid        NOT NULL REFERENCES public.neighborhoods ON DELETE CASCADE,
    organization_id     uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    demographics        jsonb       DEFAULT '{}',
    infrastructure      jsonb       DEFAULT '{}',
    market_character    jsonb       DEFAULT '{}',
    risk_factors        jsonb       DEFAULT '{}',
    growth_drivers      jsonb       DEFAULT '{}',
    calculated_at       timestamptz NOT NULL DEFAULT now(),
    created_at          timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.neighborhood_dna_profiles IS 'Rich DNA profile for each neighborhood';

CREATE INDEX idx_neighborhood_dna_org_id          ON public.neighborhood_dna_profiles (organization_id);
CREATE INDEX idx_neighborhood_dna_neighborhood_id ON public.neighborhood_dna_profiles (neighborhood_id);


-- ============================================================
-- FILE: 005_imports.sql
-- ============================================================
-- ============================================================
-- 005_imports.sql
-- Data import pipeline tables
-- ============================================================

-- ============================================================
-- dataset_imports — master import job records
-- ============================================================
CREATE TABLE public.dataset_imports (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     uuid        NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
    uploaded_by         uuid        NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
    file_name           text        NOT NULL,
    file_path           text,
    file_size           bigint,
    row_count           integer,
    status              text        NOT NULL DEFAULT 'pending' CHECK (status IN (
                            'pending',
                            'validating',
                            'mapping',
                            'importing',
                            'completed',
                            'failed',
                            'rolled_back'
                        )),
    column_mappings     jsonb       DEFAULT '{}',
    validation_errors   jsonb       DEFAULT '[]',
    imported_rows       integer     NOT NULL DEFAULT 0,
    failed_rows         integer     NOT NULL DEFAULT 0,
    duplicate_rows      integer     NOT NULL DEFAULT 0,
    idempotency_key     text        UNIQUE,
    target_table        text,
    settings            jsonb       DEFAULT '{}',
    last_successful_batch integer   NOT NULL DEFAULT 0,
    started_at          timestamptz,
    completed_at        timestamptz,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now()
);

-- Track which import inserted each market_transactions row so we can
-- perform deterministic rollbacks (fix 5 — avoid timestamp-range deletes).
-- Rollback flow: DELETE FROM market_transactions WHERE import_id = <id>
-- RLS note: this column inherits the existing market_transactions policies
-- defined in 006_rls_policies.sql (scoped by organization_id for
-- SELECT/INSERT/UPDATE/DELETE). No additional policy is required because
-- the INSERT WITH CHECK does not enumerate individual columns.
ALTER TABLE public.market_transactions
    ADD COLUMN IF NOT EXISTS import_id uuid REFERENCES public.dataset_imports(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_market_transactions_import_id
    ON public.market_transactions (import_id);

COMMENT ON TABLE public.dataset_imports IS 'Master record for each data import job';

CREATE INDEX idx_dataset_imports_org_id      ON public.dataset_imports (organization_id);
CREATE INDEX idx_dataset_imports_uploaded_by  ON public.dataset_imports (uploaded_by);
CREATE INDEX idx_dataset_imports_status       ON public.dataset_imports (status);
CREATE INDEX idx_dataset_imports_idempotency  ON public.dataset_imports (idempotency_key);

CREATE TRIGGER dataset_imports_updated_at
    BEFORE UPDATE ON public.dataset_imports
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- import_logs — per-row and per-step log entries
-- ============================================================
CREATE TABLE public.import_logs (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    import_id   uuid        NOT NULL REFERENCES public.dataset_imports ON DELETE CASCADE,
    level       text        NOT NULL CHECK (level IN ('info', 'warn', 'error')),
    message     text        NOT NULL,
    row_number  integer,
    details     jsonb       DEFAULT '{}',
    created_at  timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.import_logs IS 'Detailed log entries for each import job';

CREATE INDEX idx_import_logs_import_id ON public.import_logs (import_id);
CREATE INDEX idx_import_logs_level     ON public.import_logs (level);


-- ============================================================
-- FILE: 006_rls_policies.sql
-- ============================================================
-- ============================================================
-- 006_rls_policies.sql
-- Row-Level Security policies for ALL tables
-- ============================================================

-- ============================================================
-- Enable RLS on every table
-- ============================================================
ALTER TABLE public.profiles                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cities                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.districts                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.neighborhoods             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_types            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_classes             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_transactions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_metrics_daily      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.area_scores               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_signals           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_signals              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_signals       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.area_market_phases        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlists                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlist_items           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alert_events              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_insights        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_sections           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_branding_profiles  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_report_links       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investment_memos          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.land_assessments          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scenario_simulations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.neighborhood_dna_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dataset_imports           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_logs               ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 1. profiles
-- ============================================================
-- SELECT: user can read only their own profile
CREATE POLICY profiles_select ON public.profiles
    FOR SELECT USING (id = auth.uid());

-- UPDATE: user can update only their own profile
CREATE POLICY profiles_update ON public.profiles
    FOR UPDATE USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- INSERT is handled by the trigger on auth.users; no direct user inserts needed
-- but allow service_role inserts via the trigger (no restrictive policy)

-- ============================================================
-- 2. organizations
-- ============================================================
-- SELECT: user can see orgs they belong to
CREATE POLICY organizations_select ON public.organizations
    FOR SELECT USING (
        id IN (SELECT public.user_org_ids(auth.uid()))
    );

-- UPDATE: only owner/admin of the org
CREATE POLICY organizations_update ON public.organizations
    FOR UPDATE USING (
        id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_org_role(auth.uid(), id) IN ('owner', 'admin')
    )
    WITH CHECK (
        id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_org_role(auth.uid(), id) IN ('owner', 'admin')
    );

-- INSERT: any authenticated user can create an org
CREATE POLICY organizations_insert ON public.organizations
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================================
-- 3. organization_members
-- ============================================================
-- SELECT: members can see fellow members of their orgs
CREATE POLICY org_members_select ON public.organization_members
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

-- INSERT: only owner/admin of the org can add members
CREATE POLICY org_members_insert ON public.organization_members
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_org_role(auth.uid(), organization_id) IN ('owner', 'admin')
    );

-- UPDATE: only owner/admin of the org
CREATE POLICY org_members_update ON public.organization_members
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_org_role(auth.uid(), organization_id) IN ('owner', 'admin')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_org_role(auth.uid(), organization_id) IN ('owner', 'admin')
    );

-- DELETE: only owner/admin of the org
CREATE POLICY org_members_delete ON public.organization_members
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_org_role(auth.uid(), organization_id) IN ('owner', 'admin')
    );

-- ============================================================
-- 4. Reference data: cities, districts, neighborhoods,
--    property_types, asset_classes
--    Public SELECT, admin-only write
-- ============================================================

-- cities
CREATE POLICY cities_select ON public.cities
    FOR SELECT USING (true);
CREATE POLICY cities_insert ON public.cities
    FOR INSERT WITH CHECK (
        public.user_profile_role(auth.uid()) = 'admin'
    );
CREATE POLICY cities_update ON public.cities
    FOR UPDATE USING (
        public.user_profile_role(auth.uid()) = 'admin'
    )
    WITH CHECK (
        public.user_profile_role(auth.uid()) = 'admin'
    );
CREATE POLICY cities_delete ON public.cities
    FOR DELETE USING (
        public.user_profile_role(auth.uid()) = 'admin'
    );

-- districts
CREATE POLICY districts_select ON public.districts
    FOR SELECT USING (true);
CREATE POLICY districts_insert ON public.districts
    FOR INSERT WITH CHECK (
        public.user_profile_role(auth.uid()) = 'admin'
    );
CREATE POLICY districts_update ON public.districts
    FOR UPDATE USING (
        public.user_profile_role(auth.uid()) = 'admin'
    )
    WITH CHECK (
        public.user_profile_role(auth.uid()) = 'admin'
    );
CREATE POLICY districts_delete ON public.districts
    FOR DELETE USING (
        public.user_profile_role(auth.uid()) = 'admin'
    );

-- neighborhoods
CREATE POLICY neighborhoods_select ON public.neighborhoods
    FOR SELECT USING (true);
CREATE POLICY neighborhoods_insert ON public.neighborhoods
    FOR INSERT WITH CHECK (
        public.user_profile_role(auth.uid()) = 'admin'
    );
CREATE POLICY neighborhoods_update ON public.neighborhoods
    FOR UPDATE USING (
        public.user_profile_role(auth.uid()) = 'admin'
    )
    WITH CHECK (
        public.user_profile_role(auth.uid()) = 'admin'
    );
CREATE POLICY neighborhoods_delete ON public.neighborhoods
    FOR DELETE USING (
        public.user_profile_role(auth.uid()) = 'admin'
    );

-- property_types
CREATE POLICY property_types_select ON public.property_types
    FOR SELECT USING (true);
CREATE POLICY property_types_insert ON public.property_types
    FOR INSERT WITH CHECK (
        public.user_profile_role(auth.uid()) = 'admin'
    );
CREATE POLICY property_types_update ON public.property_types
    FOR UPDATE USING (
        public.user_profile_role(auth.uid()) = 'admin'
    )
    WITH CHECK (
        public.user_profile_role(auth.uid()) = 'admin'
    );
CREATE POLICY property_types_delete ON public.property_types
    FOR DELETE USING (
        public.user_profile_role(auth.uid()) = 'admin'
    );

-- asset_classes
CREATE POLICY asset_classes_select ON public.asset_classes
    FOR SELECT USING (true);
CREATE POLICY asset_classes_insert ON public.asset_classes
    FOR INSERT WITH CHECK (
        public.user_profile_role(auth.uid()) = 'admin'
    );
CREATE POLICY asset_classes_update ON public.asset_classes
    FOR UPDATE USING (
        public.user_profile_role(auth.uid()) = 'admin'
    )
    WITH CHECK (
        public.user_profile_role(auth.uid()) = 'admin'
    );
CREATE POLICY asset_classes_delete ON public.asset_classes
    FOR DELETE USING (
        public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 5. market_transactions
-- ============================================================
CREATE POLICY market_transactions_select ON public.market_transactions
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY market_transactions_insert ON public.market_transactions
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY market_transactions_update ON public.market_transactions
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY market_transactions_delete ON public.market_transactions
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 6. market_metrics_daily
-- ============================================================
CREATE POLICY market_metrics_select ON public.market_metrics_daily
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY market_metrics_insert ON public.market_metrics_daily
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY market_metrics_update ON public.market_metrics_daily
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY market_metrics_delete ON public.market_metrics_daily
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 7. area_scores
-- ============================================================
CREATE POLICY area_scores_select ON public.area_scores
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY area_scores_insert ON public.area_scores
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY area_scores_update ON public.area_scores
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY area_scores_delete ON public.area_scores
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 8. pricing_signals
-- ============================================================
CREATE POLICY pricing_signals_select ON public.pricing_signals
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY pricing_signals_insert ON public.pricing_signals
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY pricing_signals_update ON public.pricing_signals
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY pricing_signals_delete ON public.pricing_signals
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 9. risk_signals
-- ============================================================
CREATE POLICY risk_signals_select ON public.risk_signals
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY risk_signals_insert ON public.risk_signals
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY risk_signals_update ON public.risk_signals
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY risk_signals_delete ON public.risk_signals
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 10. opportunity_signals
-- ============================================================
CREATE POLICY opportunity_signals_select ON public.opportunity_signals
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY opportunity_signals_insert ON public.opportunity_signals
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY opportunity_signals_update ON public.opportunity_signals
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY opportunity_signals_delete ON public.opportunity_signals
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 11. area_market_phases
-- ============================================================
CREATE POLICY area_market_phases_select ON public.area_market_phases
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY area_market_phases_insert ON public.area_market_phases
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY area_market_phases_update ON public.area_market_phases
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY area_market_phases_delete ON public.area_market_phases
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 12. watchlists
-- ============================================================
CREATE POLICY watchlists_select ON public.watchlists
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY watchlists_insert ON public.watchlists
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND user_id = auth.uid()
    );

CREATE POLICY watchlists_update ON public.watchlists
    FOR UPDATE USING (
        user_id = auth.uid()
    )
    WITH CHECK (
        user_id = auth.uid()
    );

CREATE POLICY watchlists_delete ON public.watchlists
    FOR DELETE USING (
        user_id = auth.uid()
    );

-- ============================================================
-- 13. watchlist_items
-- ============================================================
CREATE POLICY watchlist_items_select ON public.watchlist_items
    FOR SELECT USING (
        watchlist_id IN (
            SELECT id FROM public.watchlists
            WHERE organization_id IN (SELECT public.user_org_ids(auth.uid()))
        )
    );

CREATE POLICY watchlist_items_insert ON public.watchlist_items
    FOR INSERT WITH CHECK (
        watchlist_id IN (
            SELECT id FROM public.watchlists
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY watchlist_items_update ON public.watchlist_items
    FOR UPDATE USING (
        watchlist_id IN (
            SELECT id FROM public.watchlists
            WHERE user_id = auth.uid()
        )
    )
    WITH CHECK (
        watchlist_id IN (
            SELECT id FROM public.watchlists
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY watchlist_items_delete ON public.watchlist_items
    FOR DELETE USING (
        watchlist_id IN (
            SELECT id FROM public.watchlists
            WHERE user_id = auth.uid()
        )
    );

-- ============================================================
-- 14. alerts
-- ============================================================
CREATE POLICY alerts_select ON public.alerts
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY alerts_insert ON public.alerts
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY alerts_update ON public.alerts
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY alerts_delete ON public.alerts
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

-- ============================================================
-- 15. alert_events
-- ============================================================
CREATE POLICY alert_events_select ON public.alert_events
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

-- INSERT: system-level (service_role); no user policy needed for direct insert
-- but allow admin/analyst for manual triggers
CREATE POLICY alert_events_insert ON public.alert_events
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY alert_events_delete ON public.alert_events
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- UPDATE: mark as read
CREATE POLICY alert_events_update ON public.alert_events
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

-- ============================================================
-- 16. generated_insights
-- ============================================================
CREATE POLICY generated_insights_select ON public.generated_insights
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY generated_insights_insert ON public.generated_insights
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY generated_insights_update ON public.generated_insights
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY generated_insights_delete ON public.generated_insights
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 17. reports
-- ============================================================
CREATE POLICY reports_select ON public.reports
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY reports_insert ON public.reports
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst', 'advisory_client')
    );

CREATE POLICY reports_update ON public.reports
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND (
            created_by = auth.uid()
            OR public.user_profile_role(auth.uid()) = 'admin'
        )
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND (
            created_by = auth.uid()
            OR public.user_profile_role(auth.uid()) = 'admin'
        )
    );

CREATE POLICY reports_delete ON public.reports
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 18. report_sections
-- ============================================================
CREATE POLICY report_sections_select ON public.report_sections
    FOR SELECT USING (
        report_id IN (
            SELECT id FROM public.reports
            WHERE organization_id IN (SELECT public.user_org_ids(auth.uid()))
        )
    );

CREATE POLICY report_sections_insert ON public.report_sections
    FOR INSERT WITH CHECK (
        report_id IN (
            SELECT id FROM public.reports
            WHERE organization_id IN (SELECT public.user_org_ids(auth.uid()))
              AND (
                  created_by = auth.uid()
                  OR public.user_profile_role(auth.uid()) = 'admin'
              )
        )
    );

CREATE POLICY report_sections_update ON public.report_sections
    FOR UPDATE USING (
        report_id IN (
            SELECT id FROM public.reports
            WHERE organization_id IN (SELECT public.user_org_ids(auth.uid()))
              AND (
                  created_by = auth.uid()
                  OR public.user_profile_role(auth.uid()) = 'admin'
              )
        )
    )
    WITH CHECK (
        report_id IN (
            SELECT id FROM public.reports
            WHERE organization_id IN (SELECT public.user_org_ids(auth.uid()))
              AND (
                  created_by = auth.uid()
                  OR public.user_profile_role(auth.uid()) = 'admin'
              )
        )
    );

CREATE POLICY report_sections_delete ON public.report_sections
    FOR DELETE USING (
        report_id IN (
            SELECT id FROM public.reports
            WHERE organization_id IN (SELECT public.user_org_ids(auth.uid()))
              AND (
                  created_by = auth.uid()
                  OR public.user_profile_role(auth.uid()) = 'admin'
              )
        )
    );

-- ============================================================
-- 19. report_branding_profiles
-- ============================================================
CREATE POLICY report_branding_select ON public.report_branding_profiles
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY report_branding_insert ON public.report_branding_profiles
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

CREATE POLICY report_branding_update ON public.report_branding_profiles
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

CREATE POLICY report_branding_delete ON public.report_branding_profiles
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 20. shared_report_links
-- ============================================================
CREATE POLICY shared_report_links_select ON public.shared_report_links
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY shared_report_links_insert ON public.shared_report_links
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND (
            public.user_profile_role(auth.uid()) = 'admin'
            OR report_id IN (
                SELECT id FROM public.reports WHERE created_by = auth.uid()
            )
        )
    );

CREATE POLICY shared_report_links_update ON public.shared_report_links
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND (
            public.user_profile_role(auth.uid()) = 'admin'
            OR report_id IN (
                SELECT id FROM public.reports WHERE created_by = auth.uid()
            )
        )
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND (
            public.user_profile_role(auth.uid()) = 'admin'
            OR report_id IN (
                SELECT id FROM public.reports WHERE created_by = auth.uid()
            )
        )
    );

CREATE POLICY shared_report_links_delete ON public.shared_report_links
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND (
            public.user_profile_role(auth.uid()) = 'admin'
            OR report_id IN (
                SELECT id FROM public.reports WHERE created_by = auth.uid()
            )
        )
    );

-- ============================================================
-- 21. investment_memos
-- ============================================================
CREATE POLICY investment_memos_select ON public.investment_memos
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY investment_memos_insert ON public.investment_memos
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY investment_memos_update ON public.investment_memos
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND (
            created_by = auth.uid()
            OR public.user_profile_role(auth.uid()) = 'admin'
        )
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND (
            created_by = auth.uid()
            OR public.user_profile_role(auth.uid()) = 'admin'
        )
    );

CREATE POLICY investment_memos_delete ON public.investment_memos
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 22. land_assessments
-- ============================================================
CREATE POLICY land_assessments_select ON public.land_assessments
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY land_assessments_insert ON public.land_assessments
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst', 'developer_client', 'advisory_client')
    );

CREATE POLICY land_assessments_update ON public.land_assessments
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND (
            created_by = auth.uid()
            OR public.user_profile_role(auth.uid()) = 'admin'
        )
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND (
            created_by = auth.uid()
            OR public.user_profile_role(auth.uid()) = 'admin'
        )
    );

CREATE POLICY land_assessments_delete ON public.land_assessments
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 23. scenario_simulations
-- ============================================================
CREATE POLICY scenario_simulations_select ON public.scenario_simulations
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY scenario_simulations_insert ON public.scenario_simulations
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY scenario_simulations_update ON public.scenario_simulations
    FOR UPDATE USING (
        created_by = auth.uid()
    )
    WITH CHECK (
        created_by = auth.uid()
    );

CREATE POLICY scenario_simulations_delete ON public.scenario_simulations
    FOR DELETE USING (
        created_by = auth.uid()
        OR (
            organization_id IN (SELECT public.user_org_ids(auth.uid()))
            AND public.user_profile_role(auth.uid()) = 'admin'
        )
    );

-- ============================================================
-- 24. neighborhood_dna_profiles
-- ============================================================
CREATE POLICY neighborhood_dna_select ON public.neighborhood_dna_profiles
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
    );

CREATE POLICY neighborhood_dna_insert ON public.neighborhood_dna_profiles
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY neighborhood_dna_update ON public.neighborhood_dna_profiles
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY neighborhood_dna_delete ON public.neighborhood_dna_profiles
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 25. dataset_imports
-- ============================================================
CREATE POLICY dataset_imports_select ON public.dataset_imports
    FOR SELECT USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY dataset_imports_insert ON public.dataset_imports
    FOR INSERT WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY dataset_imports_update ON public.dataset_imports
    FOR UPDATE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    )
    WITH CHECK (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
    );

CREATE POLICY dataset_imports_delete ON public.dataset_imports
    FOR DELETE USING (
        organization_id IN (SELECT public.user_org_ids(auth.uid()))
        AND public.user_profile_role(auth.uid()) = 'admin'
    );

-- ============================================================
-- 26. import_logs
-- ============================================================
CREATE POLICY import_logs_select ON public.import_logs
    FOR SELECT USING (
        import_id IN (
            SELECT id FROM public.dataset_imports
            WHERE organization_id IN (SELECT public.user_org_ids(auth.uid()))
              AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
        )
    );

CREATE POLICY import_logs_insert ON public.import_logs
    FOR INSERT WITH CHECK (
        import_id IN (
            SELECT id FROM public.dataset_imports
            WHERE organization_id IN (SELECT public.user_org_ids(auth.uid()))
              AND public.user_profile_role(auth.uid()) IN ('admin', 'analyst')
        )
    );

CREATE POLICY import_logs_delete ON public.import_logs
    FOR DELETE USING (
        import_id IN (
            SELECT id FROM public.dataset_imports
            WHERE organization_id IN (SELECT public.user_org_ids(auth.uid()))
              AND public.user_profile_role(auth.uid()) = 'admin'
        )
    );


-- ============================================================
-- FILE: 007_seed_data.sql
-- ============================================================
-- ============================================================
-- 007_seed_data.sql
-- Seed data: cities, districts, neighborhoods, property types,
-- asset classes (Jeddah-first)
-- ============================================================

-- ============================================================
-- Cities
-- ============================================================
INSERT INTO public.cities (id, name, name_ar, slug, country, is_primary) VALUES
    ('a1000000-0000-0000-0000-000000000001', 'Jeddah',   'جدة',           'jeddah',   'SA', true),
    ('a1000000-0000-0000-0000-000000000002', 'Riyadh',   'الرياض',        'riyadh',   'SA', false),
    ('a1000000-0000-0000-0000-000000000003', 'Dammam',   'الدمام',        'dammam',   'SA', false),
    ('a1000000-0000-0000-0000-000000000004', 'Makkah',   'مكة المكرمة',   'makkah',   'SA', false);

-- ============================================================
-- Districts (Jeddah)
-- ============================================================
INSERT INTO public.districts (id, city_id, name, name_ar, slug) VALUES
    ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'North Jeddah',   'شمال جدة',  'north-jeddah'),
    ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001', 'Central Jeddah', 'وسط جدة',   'central-jeddah'),
    ('b1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000001', 'East Jeddah',    'شرق جدة',   'east-jeddah'),
    ('b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000001', 'South Jeddah',   'جنوب جدة',  'south-jeddah');

-- Districts (Riyadh — for secondary neighborhoods)
INSERT INTO public.districts (id, city_id, name, name_ar, slug) VALUES
    ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000002', 'North Riyadh',   'شمال الرياض', 'north-riyadh');

-- Districts (Dammam — for secondary neighborhoods)
INSERT INTO public.districts (id, city_id, name, name_ar, slug) VALUES
    ('b1000000-0000-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000003', 'Central Dammam',  'وسط الدمام',  'central-dammam');

-- ============================================================
-- Neighborhoods — 12 Jeddah + 5 secondary
-- ============================================================

-- Jeddah: North
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
     'Al Shati', 'الشاطئ', 'al-shati',
     21.6500000, 39.1100000,
     'Premium waterfront district in North Jeddah with luxury towers and upscale residences.',
     'حي ساحلي راقٍ في شمال جدة يضم أبراجاً فاخرة ومساكن عالية المستوى.'),

    ('c1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
     'Obhur Al Shamaliyah', 'أبحر الشمالية', 'obhur-al-shamaliyah',
     21.7600000, 39.1300000,
     'Rapidly developing coastal area with new compounds and resort-style living.',
     'منطقة ساحلية سريعة التطور تضم مجمعات سكنية جديدة ونمط معيشة منتجعي.'),

    ('c1000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
     'Al Naeem', 'النعيم', 'al-naeem',
     21.6700000, 39.1500000,
     'Growing residential hub in north Jeddah with modern infrastructure.',
     'مركز سكني متنامٍ في شمال جدة يتميز ببنية تحتية حديثة.'),

    ('c1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
     'Al Rabwah', 'الربوة', 'al-rabwah',
     21.6800000, 39.1700000,
     'Emerging residential district showing early growth signals.',
     'حي سكني ناشئ يُظهر إشارات نمو مبكرة.'),

    ('c1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
     'Al Murjan', 'المرجان', 'al-murjan',
     21.6600000, 39.1200000,
     'Established north Jeddah neighborhood with strong market activity.',
     'حي راسخ في شمال جدة يشهد نشاطاً سوقياً قوياً.');

-- Jeddah: Central
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000006', 'b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
     'Al Zahra', 'الزهراء', 'al-zahra',
     21.5800000, 39.1700000,
     'Well-established central Jeddah district with stable property values.',
     'حي عريق في وسط جدة يتميز باستقرار قيم العقارات.'),

    ('c1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
     'Al Rawdah', 'الروضة', 'al-rawdah',
     21.5700000, 39.1900000,
     'Central residential area with early opportunity indicators.',
     'منطقة سكنية وسطية تُظهر مؤشرات فرص مبكرة.'),

    ('c1000000-0000-0000-0000-000000000008', 'b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
     'Al Salamah', 'السلامة', 'al-salamah',
     21.5900000, 39.1800000,
     'Stable central neighborhood favored by families.',
     'حي وسطي مستقر يفضله العائلات.'),

    ('c1000000-0000-0000-0000-000000000009', 'b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
     'Al Hamra', 'الحمراء', 'al-hamra',
     21.5600000, 39.2000000,
     'Active central district with high transaction volume and price momentum.',
     'حي وسطي نشط يشهد حجم صفقات مرتفع وزخم سعري.'),

    ('c1000000-0000-0000-0000-000000000010', 'b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
     'Al Safa', 'الصفا', 'al-safa',
     21.5750000, 39.1850000,
     'Steady central Jeddah district with balanced market dynamics.',
     'حي مستقر في وسط جدة يتميز بديناميكيات سوقية متوازنة.');

-- Jeddah: East
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000011', 'b1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000001',
     'Al Bawadi', 'البوادي', 'al-bawadi',
     21.5500000, 39.2200000,
     'Developing east Jeddah area with emerging investment potential.',
     'منطقة متطورة في شرق جدة تتميز بإمكانات استثمارية ناشئة.');

-- Jeddah: South
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000012', 'b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000001',
     'Al Faisaliyah', 'الفيصلية', 'al-faisaliyah-jeddah',
     21.4900000, 39.1800000,
     'South Jeddah district with lower price points and weak market activity.',
     'حي في جنوب جدة بأسعار منخفضة ونشاط سوقي ضعيف.');

-- ============================================================
-- Secondary neighborhoods: Riyadh
-- ============================================================
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000013', 'b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000002',
     'Al Olaya', 'العليا', 'al-olaya',
     24.7000000, 46.6900000,
     'Prime commercial and residential district in central Riyadh.',
     'حي تجاري وسكني رئيسي في وسط الرياض.'),

    ('c1000000-0000-0000-0000-000000000014', 'b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000002',
     'Al Narjis', 'النرجس', 'al-narjis',
     24.8200000, 46.6200000,
     'Modern suburban neighborhood in north Riyadh.',
     'حي سكني حديث في شمال الرياض.'),

    ('c1000000-0000-0000-0000-000000000015', 'b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000002',
     'Hittin', 'حطين', 'hittin',
     24.7700000, 46.6100000,
     'Upscale residential neighborhood in Riyadh.',
     'حي سكني راقٍ في الرياض.');

-- ============================================================
-- Secondary neighborhoods: Dammam
-- ============================================================
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000016', 'b1000000-0000-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000003',
     'Al Shati Al Sharqi', 'الشاطئ الشرقي', 'al-shati-al-sharqi',
     26.4300000, 50.1100000,
     'Eastern waterfront district in Dammam.',
     'حي ساحلي شرقي في الدمام.'),

    ('c1000000-0000-0000-0000-000000000017', 'b1000000-0000-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000003',
     'Al Faisaliyah', 'الفيصلية', 'al-faisaliyah-dammam',
     26.4200000, 50.0900000,
     'Central Dammam district with mixed-use development.',
     'حي وسطي في الدمام يضم تطويراً متعدد الاستخدامات.');

-- ============================================================
-- Property Types
-- ============================================================
INSERT INTO public.property_types (id, name, name_ar, slug, category) VALUES
    ('d1000000-0000-0000-0000-000000000001', 'Apartment',         'شقة',           'apartment',          'residential'),
    ('d1000000-0000-0000-0000-000000000002', 'Villa',             'فيلا',          'villa',              'residential'),
    ('d1000000-0000-0000-0000-000000000003', 'Residential Land',  'أرض سكنية',     'residential-land',   'land'),
    ('d1000000-0000-0000-0000-000000000004', 'Commercial Land',   'أرض تجارية',    'commercial-land',    'land'),
    ('d1000000-0000-0000-0000-000000000005', 'Office',            'مكتب',          'office',             'commercial');

-- ============================================================
-- Asset Classes
-- ============================================================
INSERT INTO public.asset_classes (id, name, name_ar) VALUES
    ('e1000000-0000-0000-0000-000000000001', 'Residential',  'سكني'),
    ('e1000000-0000-0000-0000-000000000002', 'Commercial',   'تجاري'),
    ('e1000000-0000-0000-0000-000000000003', 'Land',         'أراضي'),
    ('e1000000-0000-0000-0000-000000000004', 'Mixed-Use',    'متعدد الاستخدامات'),
    ('e1000000-0000-0000-0000-000000000005', 'Industrial',   'صناعي');


-- ============================================================
-- FILE: 008_schema_sync.sql
-- ============================================================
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


-- ============================================================
-- FILE: 009_fix_schema_drift.sql
-- ============================================================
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


-- ============================================================
-- FILE: 010_dashboard_aggregates.sql
-- ============================================================
-- ============================================================
-- 008_dashboard_aggregates.sql
-- Dashboard KPI aggregate function
-- ============================================================
-- Exposes a single RPC `get_dashboard_kpis(p_org_id uuid)` which
-- returns one row of headline numbers used by the executive
-- dashboard (`src/app/(app)/dashboard/page.tsx`).
--
-- Runs as SECURITY INVOKER so that existing RLS policies on
-- `area_scores`, `alerts`, and `market_transactions` continue to
-- enforce org-membership for the calling user.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_dashboard_kpis(p_org_id uuid)
RETURNS TABLE (
    total_neighborhoods   int,
    avg_score             numeric,
    opportunities_count   int,
    risks_count           int,
    active_alerts         int,
    total_transactions    int,
    avg_price_per_sqm     numeric,
    last_updated          timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
    WITH latest_scores AS (
        SELECT DISTINCT ON (a.neighborhood_id)
            a.neighborhood_id,
            a.overall_score,
            a.opportunity_score,
            a.risk_score,
            a.calculated_at
        FROM public.area_scores a
        WHERE a.organization_id = p_org_id
        ORDER BY a.neighborhood_id, a.calculated_at DESC
    ),
    score_aggregates AS (
        SELECT
            COUNT(*)::int                                                    AS total_neighborhoods,
            AVG(overall_score)::numeric                                      AS avg_score,
            COUNT(*) FILTER (WHERE opportunity_score >= 70)::int             AS opportunities_count,
            COUNT(*) FILTER (WHERE risk_score >= 70)::int                    AS risks_count,
            MAX(calculated_at)                                               AS last_updated
        FROM latest_scores
    ),
    alerts_aggregate AS (
        SELECT COUNT(*)::int AS active_alerts
        FROM public.alerts
        WHERE organization_id = p_org_id
          AND is_active = true
    ),
    transactions_aggregate AS (
        SELECT
            COUNT(*)::int                                                    AS total_transactions,
            AVG(price_per_sqm) FILTER (
                WHERE transaction_date >= (CURRENT_DATE - INTERVAL '90 days')
            )::numeric                                                       AS avg_price_per_sqm
        FROM public.market_transactions
        WHERE organization_id = p_org_id
    )
    SELECT
        sa.total_neighborhoods,
        sa.avg_score,
        sa.opportunities_count,
        sa.risks_count,
        aa.active_alerts,
        ta.total_transactions,
        ta.avg_price_per_sqm,
        sa.last_updated
    FROM score_aggregates sa
    CROSS JOIN alerts_aggregate aa
    CROSS JOIN transactions_aggregate ta;
$$;

COMMENT ON FUNCTION public.get_dashboard_kpis(uuid) IS
    'Aggregated dashboard KPIs for a given organization. SECURITY INVOKER so RLS on underlying tables enforces access.';

GRANT EXECUTE ON FUNCTION public.get_dashboard_kpis(uuid) TO authenticated;


COMMIT;
