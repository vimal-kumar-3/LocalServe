-- ============================================================================
-- TAKUMI Local Service Finder & Booking Marketplace
-- V7: Cash & UPI QR Payment System + Configurable Platform UPI Settings
-- ============================================================================

-- 1. Extend payments table for Cash collection & UPI QR verification
ALTER TABLE public.payments
    ADD COLUMN IF NOT EXISTS utr_number                   VARCHAR(100),
    ADD COLUMN IF NOT EXISTS screenshot_url               TEXT,
    ADD COLUMN IF NOT EXISTS rejection_reason             TEXT,
    ADD COLUMN IF NOT EXISTS verified_by                  BIGINT,
    ADD COLUMN IF NOT EXISTS verified_at                  TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS collected_by_professional_id BIGINT,
    ADD COLUMN IF NOT EXISTS collected_at                 TIMESTAMPTZ;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'payments_status_check'
    ) THEN
        ALTER TABLE public.payments DROP CONSTRAINT payments_status_check;
    END IF;

    ALTER TABLE public.payments
        ADD CONSTRAINT payments_status_check CHECK (
            payment_status IN (
                'PENDING',
                'PENDING_VERIFICATION',
                'CASH_COLLECTED',
                'AUTHORIZED',
                'PAID',
                'REJECTED',
                'FAILED',
                'PARTIALLY_REFUNDED',
                'REFUNDED',
                'CANCELLED'
            )
        );

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_payments_verified_by'
    ) THEN
        ALTER TABLE public.payments
            ADD CONSTRAINT fk_payments_verified_by
            FOREIGN KEY (verified_by) REFERENCES public.users(user_id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_payments_collected_by_pro'
    ) THEN
        ALTER TABLE public.payments
            ADD CONSTRAINT fk_payments_collected_by_pro
            FOREIGN KEY (collected_by_professional_id) REFERENCES public.professional_profiles(professional_id) ON DELETE SET NULL;
    END IF;
END $$;

-- Prevent duplicate UTR / transaction IDs across non-null submissions
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_utr_number
    ON public.payments (LOWER(utr_number))
    WHERE utr_number IS NOT NULL;

-- 2. Configurable TAKUMI Platform UPI QR Settings (managed by Admin)
CREATE TABLE IF NOT EXISTS public.platform_payment_settings (
    setting_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    upi_id       VARCHAR(120),
    payee_name   VARCHAR(120),
    qr_image_url TEXT,
    instructions TEXT,
    is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
    updated_by   BIGINT      REFERENCES public.users(user_id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger WHERE tgname = 'trg_platform_payment_settings_updated_at'
    ) THEN
        CREATE TRIGGER trg_platform_payment_settings_updated_at
            BEFORE UPDATE ON public.platform_payment_settings
            FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
    END IF;
END $$;
