-- ============================================================
-- BASIRA-AI — EXTRA SEED
-- Adds diverse insights, reports (with sections), and memos
-- for the basira-demo org so every listing page shows content.
-- Idempotent: clears old extras before inserting.
-- ============================================================

BEGIN;

DO $extra$
DECLARE
    v_user_id uuid := 'e9844e6f-f0f7-42e4-a070-8b5de8ddef58';
    v_org_id  uuid;
    v_nb_top1 uuid;
    v_nb_top2 uuid;
    v_nb_top3 uuid;
    v_nb_risk uuid;
    v_ptype   uuid;
    v_report_id uuid;
BEGIN
    SELECT id INTO v_org_id FROM public.organizations WHERE slug = 'basira-demo';
    IF v_org_id IS NULL THEN
        RAISE EXCEPTION 'basira-demo org not found. Run SEED_DEMO.sql first.';
    END IF;

    SELECT id INTO v_ptype FROM public.property_types LIMIT 1;

    -- Pick top-3 opportunity neighborhoods + 1 high-risk
    SELECT neighborhood_id INTO v_nb_top1
    FROM public.area_scores
    WHERE organization_id = v_org_id
    ORDER BY opportunity_score DESC NULLS LAST
    OFFSET 0 LIMIT 1;

    SELECT neighborhood_id INTO v_nb_top2
    FROM public.area_scores
    WHERE organization_id = v_org_id
    ORDER BY opportunity_score DESC NULLS LAST
    OFFSET 1 LIMIT 1;

    SELECT neighborhood_id INTO v_nb_top3
    FROM public.area_scores
    WHERE organization_id = v_org_id
    ORDER BY opportunity_score DESC NULLS LAST
    OFFSET 2 LIMIT 1;

    SELECT neighborhood_id INTO v_nb_risk
    FROM public.area_scores
    WHERE organization_id = v_org_id
    ORDER BY risk_score DESC NULLS LAST
    LIMIT 1;

    -- Clear prior extras (keep the original executive_summary insight)
    DELETE FROM public.investment_memos WHERE organization_id = v_org_id;
    DELETE FROM public.report_sections WHERE report_id IN
        (SELECT id FROM public.reports WHERE organization_id = v_org_id);
    DELETE FROM public.reports WHERE organization_id = v_org_id;
    DELETE FROM public.generated_insights
        WHERE organization_id = v_org_id AND type <> 'executive_summary';

    -- ============================================================
    -- INSIGHTS — 4 additional (one per type except executive_summary)
    -- ============================================================
    INSERT INTO public.generated_insights (
        organization_id, type, title, title_ar, content, content_ar,
        neighborhood_id, status, created_by, data
    ) VALUES
    (v_org_id, 'neighborhood_diagnosis',
     'Al Shati Deep Dive',
     'تشخيص عميق لحي الشاطئ',
     'Al Shati shows strong momentum driven by coastal demand and limited new supply. Liquidity is above regional average.',
     'يُظهر حي الشاطئ زخماً قوياً مدفوعاً بالطلب الساحلي ومحدودية المعروض الجديد. السيولة أعلى من المتوسط الإقليمي، ومؤشرات التسعير تُشير إلى استمرار النمو خلال الربعين القادمين.',
     v_nb_top1, 'published', v_user_id,
     '{"confidence_score": 0.88, "drivers": ["coastal_demand","limited_supply","infrastructure"]}'::jsonb),

    (v_org_id, 'pricing_narrative',
     'Pricing Trajectory — Al Zahra',
     'مسار التسعير — حي الزهراء',
     'Prices in Al Zahra have appreciated 12% YoY with sustained transaction volume.',
     'ارتفعت الأسعار في حي الزهراء بنسبة 12% سنوياً مع استمرار حجم الصفقات. التوقعات تُشير إلى نمو معتدل بنسبة 7-9% خلال الأشهر الـ12 القادمة مع انخفاض طفيف في السيولة.',
     v_nb_top2, 'published', v_user_id,
     '{"confidence_score": 0.81, "yoy_change": 12.4}'::jsonb),

    (v_org_id, 'investment_memo',
     'Investment Thesis — Obhur North',
     'أطروحة استثمارية — أبحر الشمالية',
     'Obhur North represents a high-conviction long position given infrastructure rollout and demographic tailwinds.',
     'تُمثّل منطقة أبحر الشمالية فرصة استثمارية قوية بالنظر إلى تطوير البنية التحتية والعوامل الديموغرافية الداعمة. نوصي بتخصيص 15-20% من المحفظة العقارية لهذه المنطقة خلال الـ18 شهراً القادمة.',
     v_nb_top3, 'published', v_user_id,
     '{"confidence_score": 0.76, "horizon_months": 18}'::jsonb),

    (v_org_id, 'feasibility_summary',
     'Feasibility — High-Risk Zone',
     'تقييم جدوى — منطقة عالية المخاطر',
     'Current feasibility in this zone is marginal. Elevated risk score limits upside.',
     'الجدوى الحالية في هذه المنطقة هامشية. درجة المخاطر المرتفعة (≥72) تحدّ من الإمكانيات. يُنصح بالانتظار حتى تستقر المؤشرات أو البحث عن فرص في مناطق أكثر استقراراً.',
     v_nb_risk, 'published', v_user_id,
     '{"confidence_score": 0.65, "recommendation": "wait"}'::jsonb);

    -- ============================================================
    -- REPORTS — 3 reports with sections
    -- ============================================================
    -- Report 1: Market Overview (published)
    INSERT INTO public.reports (
        organization_id, title, title_ar, type, status,
        created_by, description, neighborhood_id, published_at
    ) VALUES (
        v_org_id,
        'Jeddah Q1 2026 Market Overview',
        'نظرة عامة على سوق جدة — الربع الأول 2026',
        'market_overview', 'published', v_user_id,
        'تقرير شامل عن أداء سوق العقارات في جدة للربع الأول من 2026',
        NULL, now() - interval '3 days'
    ) RETURNING id INTO v_report_id;

    INSERT INTO public.report_sections (report_id, title, content, sort_order, section_type, data) VALUES
    (v_report_id, 'الملخص التنفيذي',
     'شهد سوق جدة نمواً مستقراً في الربع الأول من 2026 مع تسجيل 51 صفقة موثقة وبمتوسط سعر للمتر يبلغ 6,290 ريالاً. شمال جدة يقود النمو بـ5 أحياء في منطقة الفرص العالية.',
     1, 'text', '{}'::jsonb),
    (v_report_id, 'أبرز المؤشرات',
     'عدد الأحياء المُقيَّمة: 17 | متوسط الدرجة الإجمالية: 62.9 | الفرص المتاحة: 5 | تنبيهات نشطة: 3',
     2, 'bullets', '{}'::jsonb),
    (v_report_id, 'التوصيات',
     'نوصي بالتركيز على شمال جدة مع متابعة دقيقة للأحياء ذات المخاطر المرتفعة. الحذر مطلوب في المناطق ذات درجة المخاطر ≥70.',
     3, 'text', '{}'::jsonb);

    -- Report 2: Neighborhood analysis (completed)
    INSERT INTO public.reports (
        organization_id, title, title_ar, type, status,
        created_by, description, neighborhood_id
    ) VALUES (
        v_org_id,
        'North Jeddah Deep Analysis',
        'تحليل متعمق لشمال جدة',
        'neighborhood_analysis', 'completed', v_user_id,
        'تحليل تفصيلي لأحياء شمال جدة مع مقارنة أداء الربع',
        v_nb_top1
    ) RETURNING id INTO v_report_id;

    INSERT INTO public.report_sections (report_id, title, content, sort_order, section_type, data) VALUES
    (v_report_id, 'نبذة عن المنطقة',
     'شمال جدة يُعدّ من أكثر المناطق ديناميكية في السوق العقاري بفضل التطوير المستمر للبنية التحتية والقرب من الشاطئ.',
     1, 'text', '{}'::jsonb),
    (v_report_id, 'تحليل الأسعار',
     'متوسط سعر المتر في شمال جدة يتراوح بين 5,500 و 7,800 ريال حسب الحي والموقع.',
     2, 'text', '{}'::jsonb);

    -- Report 3: Investment opportunity (draft)
    INSERT INTO public.reports (
        organization_id, title, title_ar, type, status,
        created_by, description
    ) VALUES (
        v_org_id,
        'Top 5 Investment Opportunities',
        'أفضل 5 فرص استثمارية في جدة',
        'investment_opportunity', 'draft', v_user_id,
        'قائمة بأبرز الفرص الاستثمارية المُحدّدة بناءً على محرك التقييم'
    );

    -- ============================================================
    -- INVESTMENT MEMOS — 4 memos with varied recommendations
    -- ============================================================
    INSERT INTO public.investment_memos (
        organization_id, neighborhood_id, property_type_id, title, content,
        status, recommendation, risk_level, expected_roi, investment_amount,
        type, created_by, financial_data
    ) VALUES
    (v_org_id, v_nb_top1, v_ptype,
     'مذكرة استثمارية: حي الشاطئ',
     'تحليل الفرصة الاستثمارية في حي الشاطئ يُشير إلى عائد متوقع مرتفع مع مخاطر منخفضة. الموقع الساحلي والبنية التحتية المتطورة يدعمان الأطروحة. نوصي بالشراء بقوة.',
     'published', 'strong_buy', 'low', 18.5, 5000000, 'acquisition', v_user_id,
     '{"irr": 18.5, "npv": 1200000, "payback_years": 5.2}'::jsonb),

    (v_org_id, v_nb_top2, v_ptype,
     'مذكرة استثمارية: حي الزهراء',
     'الزهراء يُقدّم فرصة متوازنة مع عائد معقول ومخاطر محدودة. التوصية بالشراء مع مراقبة نشطة.',
     'approved', 'buy', 'medium', 13.2, 3500000, 'acquisition', v_user_id,
     '{"irr": 13.2, "npv": 650000, "payback_years": 7.1}'::jsonb),

    (v_org_id, v_nb_top3, v_ptype,
     'مذكرة استثمارية: أبحر الشمالية',
     'أطروحة استثمارية متوسطة-طويلة الأمد مع إمكانات نمو قوية مدفوعة بالتطوير.',
     'in_review', 'buy', 'medium', 15.0, 4200000, 'development', v_user_id,
     '{"irr": 15.0, "npv": 850000, "payback_years": 6.5}'::jsonb),

    (v_org_id, v_nb_risk, v_ptype,
     'مذكرة استثمارية: منطقة عالية المخاطر',
     'المنطقة تُظهر درجة مخاطر مرتفعة. نوصي بعدم الشراء حالياً والانتظار لاستقرار المؤشرات.',
     'published', 'hold', 'high', 5.0, 2000000, 'general', v_user_id,
     '{"irr": 5.0, "npv": -150000, "payback_years": 12}'::jsonb);

    RAISE NOTICE 'Extra seed complete: 4 insights, 3 reports, 4 memos';
END
$extra$;

COMMIT;

-- Verification
SELECT
    (SELECT COUNT(*) FROM public.generated_insights WHERE organization_id = (SELECT id FROM public.organizations WHERE slug='basira-demo')) AS insights,
    (SELECT COUNT(*) FROM public.reports           WHERE organization_id = (SELECT id FROM public.organizations WHERE slug='basira-demo')) AS reports,
    (SELECT COUNT(*) FROM public.report_sections   WHERE report_id IN (SELECT id FROM public.reports WHERE organization_id = (SELECT id FROM public.organizations WHERE slug='basira-demo'))) AS sections,
    (SELECT COUNT(*) FROM public.investment_memos  WHERE organization_id = (SELECT id FROM public.organizations WHERE slug='basira-demo')) AS memos;
