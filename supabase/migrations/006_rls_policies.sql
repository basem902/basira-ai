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
