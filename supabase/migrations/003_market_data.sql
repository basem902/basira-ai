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
