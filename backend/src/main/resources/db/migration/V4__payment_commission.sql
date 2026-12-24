-- ============================================================================
-- TAKUMI Local Service Finder & Booking Marketplace
-- V4: Payment, Commission Rules, Ledger Entries, Settlements & Refunds
-- ============================================================================

-- 12. Commission Rules
CREATE TABLE IF NOT EXISTS public.commission_rules (
    rule_id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id     BIGINT,
    rule_name       VARCHAR(100)   NOT NULL UNIQUE,
    commission_type VARCHAR(20)    NOT NULL DEFAULT 'PERCENTAGE',
    percentage_rate NUMERIC(5, 2)  NOT NULL DEFAULT 15.00,
    flat_fee        NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    min_commission  NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    max_commission  NUMERIC(10, 2),
    is_active       BOOLEAN        NOT NULL DEFAULT TRUE,
    effective_from  TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    effective_to    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT commission_rules_type_check CHECK (commission_type IN ('PERCENTAGE', 'FLAT', 'HYBRID')),
    CONSTRAINT commission_rules_pct_check CHECK (percentage_rate >= 0.00 AND percentage_rate <= 100.00),
    CONSTRAINT commission_rules_flat_check CHECK (flat_fee >= 0.00),
    CONSTRAINT commission_rules_min_check CHECK (min_commission >= 0.00),
    CONSTRAINT commission_rules_max_check CHECK (max_commission IS NULL OR max_commission >= min_commission),
    CONSTRAINT fk_commission_rules_category_id FOREIGN KEY (category_id) REFERENCES public.service_categories(category_id) ON DELETE SET NULL
);

-- 13. Payments (Online & Cash payments with idempotency key)
CREATE TABLE IF NOT EXISTS public.payments (
    payment_id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id             BIGINT         NOT NULL,
    customer_id            BIGINT         NOT NULL,
    payment_method         VARCHAR(20)    NOT NULL,
    payment_status         VARCHAR(30)    NOT NULL DEFAULT 'PENDING',
    gross_amount           NUMERIC(12, 2) NOT NULL,
    currency               CHAR(3)        NOT NULL DEFAULT 'INR',
    gateway_name           VARCHAR(50),
    gateway_transaction_id VARCHAR(150),
    idempotency_key        VARCHAR(120)   UNIQUE,
    paid_at                TIMESTAMPTZ,
    created_at             TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at             TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT payments_method_check CHECK (payment_method IN ('ONLINE', 'CASH')),
    CONSTRAINT payments_status_check CHECK (
        payment_status IN ('PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED', 'CANCELLED')
    ),
    CONSTRAINT payments_amount_check CHECK (gross_amount >= 0.00),
    CONSTRAINT fk_payments_booking_id FOREIGN KEY (booking_id) REFERENCES public.bookings(booking_id) ON DELETE RESTRICT,
    CONSTRAINT fk_payments_customer_id FOREIGN KEY (customer_id) REFERENCES public.users(user_id) ON DELETE RESTRICT
);

-- 14. Professional Settlements (Payout batches)
CREATE TABLE IF NOT EXISTS public.professional_settlements (
    settlement_id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    professional_id      BIGINT         NOT NULL,
    settlement_reference VARCHAR(60)    NOT NULL UNIQUE,
    period_start         DATE           NOT NULL,
    period_end           DATE           NOT NULL,
    gross_amount         NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    commission_deducted  NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    refund_deducted      NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    net_payout_amount    NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    settlement_status    VARCHAR(20)    NOT NULL DEFAULT 'PENDING',
    payout_method        VARCHAR(40),
    payout_reference     VARCHAR(150),
    settled_at           TIMESTAMPTZ,
    created_at           TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT settlements_period_check CHECK (period_end >= period_start),
    CONSTRAINT settlements_amounts_check CHECK (
        gross_amount >= 0.00 AND commission_deducted >= 0.00 AND refund_deducted >= 0.00
    ),
    CONSTRAINT settlements_status_check CHECK (
        settlement_status IN ('PENDING', 'PROCESSING', 'PAID', 'FAILED', 'ON_HOLD')
    ),
    CONSTRAINT fk_settlements_professional_id FOREIGN KEY (professional_id) REFERENCES public.professional_profiles(professional_id) ON DELETE RESTRICT
);

-- 15. Ledger Entries (Immutable financial ledger for bookings, commissions, earnings & payouts)
CREATE TABLE IF NOT EXISTS public.ledger_entries (
    entry_id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id         BIGINT,
    payment_id         BIGINT,
    professional_id    BIGINT,
    settlement_id      BIGINT,
    commission_rule_id BIGINT,
    entry_type         VARCHAR(35)    NOT NULL,
    direction          VARCHAR(10)    NOT NULL,
    amount             NUMERIC(12, 2) NOT NULL,
    currency           CHAR(3)        NOT NULL DEFAULT 'INR',
    description        TEXT,
    created_at         TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ledger_entries_type_check CHECK (
        entry_type IN (
            'CUSTOMER_PAYMENT',
            'PLATFORM_COMMISSION',
            'PROFESSIONAL_EARNING',
            'REFUND_DEBIT',
            'SETTLEMENT_PAYOUT',
            'ADJUSTMENT'
        )
    ),
    CONSTRAINT ledger_entries_direction_check CHECK (direction IN ('CREDIT', 'DEBIT')),
    CONSTRAINT ledger_entries_amount_check CHECK (amount >= 0.00),
    CONSTRAINT fk_ledger_booking_id FOREIGN KEY (booking_id) REFERENCES public.bookings(booking_id) ON DELETE RESTRICT,
    CONSTRAINT fk_ledger_payment_id FOREIGN KEY (payment_id) REFERENCES public.payments(payment_id) ON DELETE RESTRICT,
    CONSTRAINT fk_ledger_professional_id FOREIGN KEY (professional_id) REFERENCES public.professional_profiles(professional_id) ON DELETE RESTRICT,
    CONSTRAINT fk_ledger_settlement_id FOREIGN KEY (settlement_id) REFERENCES public.professional_settlements(settlement_id) ON DELETE RESTRICT,
    CONSTRAINT fk_ledger_commission_rule_id FOREIGN KEY (commission_rule_id) REFERENCES public.commission_rules(rule_id) ON DELETE SET NULL
);

-- 16. Refunds
CREATE TABLE IF NOT EXISTS public.refunds (
    refund_id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    payment_id           BIGINT         NOT NULL,
    booking_id           BIGINT         NOT NULL,
    initiated_by_user_id BIGINT,
    refund_amount        NUMERIC(12, 2) NOT NULL,
    reason               TEXT           NOT NULL,
    refund_status        VARCHAR(20)    NOT NULL DEFAULT 'REQUESTED',
    gateway_refund_id    VARCHAR(150),
    processed_at         TIMESTAMPTZ,
    created_at           TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT refunds_amount_check CHECK (refund_amount > 0.00),
    CONSTRAINT refunds_status_check CHECK (
        refund_status IN ('REQUESTED', 'APPROVED', 'PROCESSING', 'COMPLETED', 'REJECTED', 'FAILED')
    ),
    CONSTRAINT fk_refunds_payment_id FOREIGN KEY (payment_id) REFERENCES public.payments(payment_id) ON DELETE RESTRICT,
    CONSTRAINT fk_refunds_booking_id FOREIGN KEY (booking_id) REFERENCES public.bookings(booking_id) ON DELETE RESTRICT,
    CONSTRAINT fk_refunds_initiated_by FOREIGN KEY (initiated_by_user_id) REFERENCES public.users(user_id) ON DELETE SET NULL
);
