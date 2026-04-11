-- ============================================================
-- BASIRA-AI — DEMO SEED
-- Creates one demo organization, links user basem902@basira.com
-- as owner, and populates area_scores, market_transactions,
-- area_market_phases, alerts, a watchlist, and an executive
-- insight so the dashboard shows real numbers.
-- Idempotent: wrapped in a DO block that re-uses existing
-- org if this script has already been run.
-- ============================================================

BEGIN;

DO $seed$
DECLARE
    v_user_id     uuid := 'e9844e6f-f0f7-42e4-a070-8b5de8ddef58'; -- basem902@basira.com
    v_org_id      uuid;
    v_watchlist_id uuid;
    v_property_id uuid;
    v_nb RECORD;
    v_idx int := 0;
    v_now timestamptz := now();
    v_overall numeric;
    v_opp numeric;
    v_risk numeric;
    v_liq numeric;
    v_mom numeric;
    v_phase text;
BEGIN
    -- 1. Organization (idempotent by slug)
    INSERT INTO public.organizations (name, name_ar, slug, plan)
    VALUES ('Basira Demo', 'بصيرة تجريبي', 'basira-demo', 'professional')
    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_org_id;

    RAISE NOTICE 'Organization id: %', v_org_id;

    -- 2. Organization member (owner) — idempotent via composite
    INSERT INTO public.organization_members (organization_id, user_id, role)
    VALUES (v_org_id, v_user_id, 'owner')
    ON CONFLICT DO NOTHING;

    -- 3. Clear any prior demo rows for this org (so re-running is clean)
    DELETE FROM public.watchlist_items WHERE watchlist_id IN
        (SELECT id FROM public.watchlists WHERE organization_id = v_org_id);
    DELETE FROM public.watchlists       WHERE organization_id = v_org_id;
    DELETE FROM public.alerts           WHERE organization_id = v_org_id;
    DELETE FROM public.area_market_phases WHERE organization_id = v_org_id;
    DELETE FROM public.area_scores      WHERE organization_id = v_org_id;
    DELETE FROM public.market_transactions WHERE organization_id = v_org_id;
    DELETE FROM public.generated_insights WHERE organization_id = v_org_id;

    -- 4. Pick one property type for transactions
    SELECT id INTO v_property_id FROM public.property_types LIMIT 1;

    -- 5. area_scores + area_market_phases per neighborhood
    FOR v_nb IN SELECT id, name_ar FROM public.neighborhoods ORDER BY name_ar LOOP
        v_idx := v_idx + 1;

        -- Spread scores so KPI counts are non-trivial:
        --   indexes 1-5  -> high opportunity (>= 70)
        --   indexes 6-9  -> balanced
        --   indexes 10-12 -> high risk (>= 70)
        --   rest        -> mid-range
        IF v_idx <= 5 THEN
            v_overall := 78 + (v_idx * 1.5);
            v_opp     := 80 + (v_idx * 2);
            v_risk    := 25 + v_idx;
            v_phase   := 'rising';
        ELSIF v_idx <= 9 THEN
            v_overall := 60 + (v_idx - 5);
            v_opp     := 55 + (v_idx - 5) * 2;
            v_risk    := 40 + (v_idx - 5) * 3;
            v_phase   := 'stable';
        ELSIF v_idx <= 12 THEN
            v_overall := 40 + (v_idx - 9) * 2;
            v_opp     := 30 + (v_idx - 9) * 3;
            v_risk    := 72 + (v_idx - 9) * 2;
            v_phase   := 'weak';
        ELSE
            v_overall := 55;
            v_opp     := 50;
            v_risk    := 50;
            v_phase   := 'stable';
        END IF;

        v_liq := 50 + ((v_idx * 3) % 40);
        v_mom := 45 + ((v_idx * 7) % 45);

        INSERT INTO public.area_scores (
            neighborhood_id, organization_id,
            overall_score, opportunity_score, risk_score,
            liquidity_score, momentum_score, pricing_confidence,
            calculated_at
        ) VALUES (
            v_nb.id, v_org_id,
            v_overall, v_opp, v_risk,
            v_liq, v_mom, 0.85,
            v_now - (v_idx || ' hours')::interval
        );

        INSERT INTO public.area_market_phases (
            neighborhood_id, organization_id,
            phase, started_at, confidence
        ) VALUES (
            v_nb.id, v_org_id,
            v_phase, v_now - '30 days'::interval, 0.75
        );

        -- Seed 3 recent market_transactions per neighborhood
        -- price_per_sqm is a GENERATED ALWAYS column — do not insert
        INSERT INTO public.market_transactions (
            neighborhood_id, property_type_id, organization_id,
            transaction_date, price, area_sqm, source
        )
        SELECT
            v_nb.id, v_property_id, v_org_id,
            (CURRENT_DATE - ((g * 11) || ' days')::interval)::date,
            1500000 + (g * 125000) + (v_idx * 50000),
            300 + (g * 25),
            'demo_seed'
        FROM generate_series(1, 3) AS g;
    END LOOP;

    -- 6. Three active alerts
    INSERT INTO public.alerts (organization_id, name, type, conditions, status, created_by)
    VALUES
        (v_org_id, 'تنبيه: ارتفاع في أسعار شمال جدة', 'price_change',
         '{"threshold": 10, "direction": "up"}'::jsonb, 'active', v_user_id),
        (v_org_id, 'تنبيه: انخفاض درجة السيولة', 'score_change',
         '{"metric": "liquidity", "threshold": 50}'::jsonb, 'active', v_user_id),
        (v_org_id, 'تنبيه: فرصة استثمارية جديدة', 'signal_detected',
         '{"signal": "opportunity", "min_score": 75}'::jsonb, 'active', v_user_id);

    -- 7. Watchlist + items (top 5 opportunities)
    INSERT INTO public.watchlists (organization_id, created_by, name, description)
    VALUES (v_org_id, v_user_id, 'أفضل الفرص في جدة', 'أعلى خمسة أحياء حسب درجة الفرصة')
    RETURNING id INTO v_watchlist_id;

    INSERT INTO public.watchlist_items (watchlist_id, neighborhood_id, note)
    SELECT v_watchlist_id, a.neighborhood_id, 'فرصة استثمارية واعدة'
    FROM public.area_scores a
    WHERE a.organization_id = v_org_id
    ORDER BY a.opportunity_score DESC NULLS LAST
    LIMIT 5;

    -- 8. One executive summary insight
    INSERT INTO public.generated_insights (
        organization_id, type, title, title_ar,
        content, content_ar, status, created_by
    ) VALUES (
        v_org_id, 'executive_summary',
        'Jeddah Market Overview',
        'نظرة تنفيذية على سوق جدة',
        'The Jeddah market is showing strong momentum in five high-opportunity neighborhoods.',
        'يُظهر سوق جدة زخماً قوياً في خمسة أحياء ذات درجة فرصة مرتفعة. البيانات تشير إلى استقرار في المناطق الوسطى ونمو مستمر في شمال جدة. يوصى بمتابعة التطورات في المناطق عالية المخاطر للحفاظ على التوازن في المحفظة الاستثمارية.',
        'published',
        v_user_id
    );

    RAISE NOTICE 'Demo seed complete for org %', v_org_id;
END
$seed$;

COMMIT;

-- Final verification
SELECT
    (SELECT COUNT(*) FROM public.area_scores      WHERE organization_id = (SELECT id FROM public.organizations WHERE slug='basira-demo')) AS scores,
    (SELECT COUNT(*) FROM public.market_transactions WHERE organization_id = (SELECT id FROM public.organizations WHERE slug='basira-demo')) AS transactions,
    (SELECT COUNT(*) FROM public.alerts           WHERE organization_id = (SELECT id FROM public.organizations WHERE slug='basira-demo') AND status='active') AS active_alerts,
    (SELECT COUNT(*) FROM public.watchlists       WHERE organization_id = (SELECT id FROM public.organizations WHERE slug='basira-demo')) AS watchlists;
