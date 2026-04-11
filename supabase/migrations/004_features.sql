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
