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
