-- ============================================================
-- 012_performance_indexes.sql
-- Composite / covering indexes for hot query paths
--
-- All indexes use IF NOT EXISTS so the migration is idempotent.
-- No CONCURRENTLY — Management API wraps queries in an implicit txn.
--
-- Each index is annotated with the service + query pattern it serves.
-- Existing single-column indexes (from 001..009) are left in place;
-- these composites are additive for multi-column predicates and
-- sort-order tie-breakers identified by reading src/services/*.ts.
-- ============================================================

-- ============================================================
-- area_scores — scoring engine / dashboard hot path
-- Services: dashboard.service.ts, scoring.service.ts, neighborhoods.service.ts
-- ============================================================

-- Latest score per org: .eq(organization_id).order(calculated_at desc).limit(1)
CREATE INDEX IF NOT EXISTS idx_area_scores_org_calculated
    ON public.area_scores (organization_id, calculated_at DESC);

-- Latest score per neighborhood within org:
-- .eq(organization_id).eq(neighborhood_id).order(calculated_at desc).limit(1)
CREATE INDEX IF NOT EXISTS idx_area_scores_org_neighborhood_calculated
    ON public.area_scores (organization_id, neighborhood_id, calculated_at DESC);

-- Top opportunities dashboard widget:
-- .eq(organization_id).order(opportunity_score desc)
CREATE INDEX IF NOT EXISTS idx_area_scores_org_opportunity
    ON public.area_scores (organization_id, opportunity_score DESC);

-- Top ranking leaderboard:
-- .eq(organization_id).order(overall_score desc)
CREATE INDEX IF NOT EXISTS idx_area_scores_org_overall
    ON public.area_scores (organization_id, overall_score DESC);

-- ============================================================
-- area_market_phases — current phase lookup
-- Services: neighborhoods.service.ts, dashboard.service.ts
-- ============================================================

-- Latest phase per neighborhood:
-- .eq(organization_id).eq(neighborhood_id).order(started_at desc).limit(1)
CREATE INDEX IF NOT EXISTS idx_area_market_phases_org_neighborhood_started
    ON public.area_market_phases (organization_id, neighborhood_id, started_at DESC);

-- ============================================================
-- market_transactions — pricing / land / dashboard history
-- Services: pricing.service.ts, land.service.ts, dashboard.service.ts
-- ============================================================

-- Recent org-wide transactions:
-- .eq(organization_id).order(transaction_date desc)
CREATE INDEX IF NOT EXISTS idx_market_transactions_org_date
    ON public.market_transactions (organization_id, transaction_date DESC);

-- Per-neighborhood transaction history:
-- .eq(organization_id).eq(neighborhood_id).order(transaction_date desc)
CREATE INDEX IF NOT EXISTS idx_market_transactions_org_neighborhood_date
    ON public.market_transactions (organization_id, neighborhood_id, transaction_date DESC);

-- Property-type filtered history:
-- .eq(organization_id).eq(property_type_id).order(transaction_date desc)
CREATE INDEX IF NOT EXISTS idx_market_transactions_org_propertytype_date
    ON public.market_transactions (organization_id, property_type_id, transaction_date DESC);

-- ============================================================
-- alerts / alert_events — watchtower hot path
-- Services: watchtower.service.ts
-- NOTE: idx_alerts_status already exists from 008_schema_sync.sql
-- ============================================================

-- List alerts by status, newest first:
-- .eq(organization_id).eq(status, ...).order(created_at desc)
CREATE INDEX IF NOT EXISTS idx_alerts_org_status_created
    ON public.alerts (organization_id, status, created_at DESC);

-- Alert events per alert, newest first:
-- .eq(alert_id).order(triggered_at desc)
-- (also covers org + alert scoped queries)
CREATE INDEX IF NOT EXISTS idx_alert_events_org_alert_triggered
    ON public.alert_events (organization_id, alert_id, triggered_at DESC);

-- ============================================================
-- generated_insights — insights.service.ts
-- ============================================================

-- List insights by type + status, newest first:
-- .eq(organization_id).eq(type).eq(status).order(created_at desc)
CREATE INDEX IF NOT EXISTS idx_generated_insights_org_type_status_created
    ON public.generated_insights (organization_id, type, status, created_at DESC);

-- Per-neighborhood insight lookups:
-- .eq(organization_id).eq(neighborhood_id)
CREATE INDEX IF NOT EXISTS idx_generated_insights_org_neighborhood
    ON public.generated_insights (organization_id, neighborhood_id);

-- ============================================================
-- reports / report_sections — reports.service.ts
-- ============================================================

-- List reports by type + status, newest first:
-- .eq(organization_id).eq(type).eq(status).order(updated_at desc)
CREATE INDEX IF NOT EXISTS idx_reports_org_type_status_created
    ON public.reports (organization_id, type, status, created_at DESC);

-- Section ordering within a report:
-- .eq(report_id).order(sort_order asc)
-- (single-col idx_report_sections_report_id exists; this covers the ORDER BY too)
CREATE INDEX IF NOT EXISTS idx_report_sections_report_sort
    ON public.report_sections (report_id, sort_order);

-- ============================================================
-- investment_memos — memos.service.ts
-- ============================================================

-- Per-neighborhood memo history:
-- .eq(organization_id).eq(neighborhood_id).order(updated_at/created_at desc)
CREATE INDEX IF NOT EXISTS idx_investment_memos_org_neighborhood_created
    ON public.investment_memos (organization_id, neighborhood_id, created_at DESC);

-- Memo list by status, newest first:
-- .eq(organization_id).eq(status).order(updated_at/created_at desc)
CREATE INDEX IF NOT EXISTS idx_investment_memos_org_status_created
    ON public.investment_memos (organization_id, status, created_at DESC);

-- ============================================================
-- watchlists / watchlist_items — watchlists.service.ts
-- NOTE: idx_watchlist_items_watchlist_id already exists from 004_features.sql
-- ============================================================

-- Watchlist list ordering:
-- .eq(organization_id).order(created_at/updated_at desc)
CREATE INDEX IF NOT EXISTS idx_watchlists_org_created
    ON public.watchlists (organization_id, created_at DESC);

-- ============================================================
-- dataset_imports / import_logs — imports.service.ts
-- ============================================================

-- Import job list by status, newest first:
-- .eq(organization_id).eq(status, ...).order(created_at desc)
CREATE INDEX IF NOT EXISTS idx_dataset_imports_org_status_created
    ON public.dataset_imports (organization_id, status, created_at DESC);

-- Log entries for a given import, chronological:
-- .eq(import_id).order(created_at asc)
CREATE INDEX IF NOT EXISTS idx_import_logs_import_created
    ON public.import_logs (import_id, created_at DESC);

-- ============================================================
-- land_assessments / scenario_simulations — land.service.ts, simulator.service.ts
-- ============================================================

-- Land assessment list, newest first:
-- .eq(organization_id).order(created_at desc)
CREATE INDEX IF NOT EXISTS idx_land_assessments_org_created
    ON public.land_assessments (organization_id, created_at DESC);

-- Scenario simulation list, newest first:
-- .eq(organization_id).order(created_at desc)
CREATE INDEX IF NOT EXISTS idx_scenario_simulations_org_created
    ON public.scenario_simulations (organization_id, created_at DESC);

-- ============================================================
-- Reference-data lookups — neighborhoods
-- NOTE: idx_neighborhoods_city_id, idx_neighborhoods_district_id, and
-- idx_neighborhoods_slug all already exist from 002_reference_data.sql.
-- No additional indexes needed.
-- ============================================================
