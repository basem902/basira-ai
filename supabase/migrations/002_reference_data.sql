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
