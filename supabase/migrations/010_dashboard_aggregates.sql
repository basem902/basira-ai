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
          AND status = 'active'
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
