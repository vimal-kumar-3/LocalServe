-- ============================================================================
-- TAKUMI Local Service Finder & Booking Marketplace
-- Consolidated PostgreSQL 18 Reference Schema (20 Normalized Tables)
--
-- NOTE: For live database evolution, use the ordered Flyway migrations in:
--   backend/src/main/resources/db/migration/V1__initial_schema.sql .. V6
-- This consolidated file is a clean, deduplicated reference without
-- destructive DROP/TRUNCATE statements.
-- ============================================================================

-- 1. Roles
CREATE TABLE IF NOT EXISTS public.roles (
    role_id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_name   VARCHAR(30) NOT NULL UNIQUE,
    description TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT roles_role_name_check CHECK (role_name IN ('ADMIN', 'CUSTOMER', 'PROFESSIONAL'))
);

-- 2. Users
CREATE TABLE IF NOT EXISTS public.users (
    user_id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_id             BIGINT REFERENCES public.roles(role_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    full_name           VARCHAR(100) NOT NULL,
    email               VARCHAR(150) NOT NULL UNIQUE,
    phone               VARCHAR(15)  NOT NULL UNIQUE,
    password_hash       VARCHAR(255) NOT NULL,
    role                VARCHAR(20)  NOT NULL,
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    default_address     TEXT,
    default_area        VARCHAR(150),
    default_postal_code VARCHAR(10),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT users_role_check CHECK (role IN ('CUSTOMER', 'PROFESSIONAL', 'ADMIN'))
);

-- 3. Service Categories
CREATE TABLE IF NOT EXISTS public.service_categories (
    category_id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_name  VARCHAR(100) NOT NULL UNIQUE,
    slug           VARCHAR(80)  UNIQUE,
    icon           VARCHAR(50),
    starting_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (starting_price >= 0),
    description    TEXT,
    is_active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Professional Profiles
CREATE TABLE IF NOT EXISTS public.professional_profiles (
    professional_id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id             BIGINT NOT NULL UNIQUE REFERENCES public.users(user_id) ON DELETE CASCADE,
    experience_years    INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
    verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (verification_status IN ('PENDING', 'NEEDS_CORRECTION', 'APPROVED', 'REJECTED', 'BLOCKED')),
    account_status      VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (account_status IN ('PENDING', 'ACTIVE', 'REJECTED', 'BLOCKED')),
    bio                 TEXT,
    admin_note          TEXT,
    profile_photo_url   TEXT,
    average_rating      NUMERIC(3, 2) NOT NULL DEFAULT 0.00 CHECK (average_rating >= 0.00 AND average_rating <= 5.00),
    total_reviews       INTEGER NOT NULL DEFAULT 0,
    jobs_completed      INTEGER NOT NULL DEFAULT 0,
    approved_by         BIGINT REFERENCES public.users(user_id) ON DELETE SET NULL,
    approved_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. Professional Documents (Private storage keys; restricted to admin review)
CREATE TABLE IF NOT EXISTS public.professional_documents (
    document_id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    professional_id     BIGINT NOT NULL REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE,
    document_type       VARCHAR(50) NOT NULL,
    document_url        TEXT NOT NULL,
    storage_key         TEXT,
    mime_type           VARCHAR(100),
    file_size_bytes     BIGINT,
    is_private          BOOLEAN NOT NULL DEFAULT TRUE,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (verification_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    reviewed_by         BIGINT REFERENCES public.users(user_id) ON DELETE SET NULL,
    reviewed_at         TIMESTAMPTZ,
    rejection_reason    TEXT,
    uploaded_at         TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. Professional Services
CREATE TABLE IF NOT EXISTS public.professional_services (
    professional_service_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    professional_id         BIGINT NOT NULL REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE,
    category_id             BIGINT NOT NULL REFERENCES public.service_categories(category_id) ON DELETE RESTRICT,
    base_price              NUMERIC(10, 2) CHECK (base_price >= 0),
    is_available            BOOLEAN NOT NULL DEFAULT TRUE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_professional_services_prof_cat UNIQUE (professional_id, category_id)
);

-- 7. Service Locations
CREATE TABLE IF NOT EXISTS public.service_locations (
    location_id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    professional_id   BIGINT NOT NULL REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE,
    city              VARCHAR(100) NOT NULL,
    state             VARCHAR(100) NOT NULL,
    area              VARCHAR(150),
    postal_code       VARCHAR(10),
    latitude          NUMERIC(10, 7) CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
    longitude         NUMERIC(10, 7) CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
    service_radius_km NUMERIC(5, 2) NOT NULL DEFAULT 10.00 CHECK (service_radius_km > 0 AND service_radius_km <= 200),
    is_primary        BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 8. Availability
CREATE TABLE IF NOT EXISTS public.availability (
    availability_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    professional_id BIGINT NOT NULL REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE,
    day_of_week     SMALLINT CHECK (day_of_week IS NULL OR (day_of_week >= 0 AND day_of_week <= 6)),
    specific_date   DATE,
    start_time      TIME NOT NULL,
    end_time        TIME NOT NULL,
    is_available    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (day_of_week IS NOT NULL OR specific_date IS NOT NULL),
    CHECK (end_time > start_time)
);

-- 9. Bookings
CREATE TABLE IF NOT EXISTS public.bookings (
    booking_id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_number       VARCHAR(30)  NOT NULL UNIQUE,
    customer_id         BIGINT       NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT,
    professional_id     BIGINT       REFERENCES public.professional_profiles(professional_id) ON DELETE SET NULL,
    category_id         BIGINT       NOT NULL REFERENCES public.service_categories(category_id) ON DELETE RESTRICT,
    work_type           VARCHAR(150) NOT NULL,
    description         TEXT,
    service_address     TEXT         NOT NULL,
    landmark            VARCHAR(200),
    area                VARCHAR(150),
    postal_code         VARCHAR(10),
    latitude            NUMERIC(10, 7) CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
    longitude           NUMERIC(10, 7) CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
    scheduled_date      DATE         NOT NULL,
    time_slot           VARCHAR(50)  NOT NULL,
    start_otp           VARCHAR(10),
    otp_verified        BOOLEAN      NOT NULL DEFAULT FALSE,
    estimated_price     NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (estimated_price >= 0),
    final_price         NUMERIC(10, 2) CHECK (final_price IS NULL OR final_price >= 0),
    status              VARCHAR(30)  NOT NULL DEFAULT 'REQUESTED'
        CHECK (status IN ('REQUESTED','QUOTED','CONFIRMED','ACCEPTED','ON_THE_WAY','ARRIVED','IN_PROGRESS','COMPLETED','CANCELLED','REJECTED')),
    cancellation_reason TEXT,
    accepted_at         TIMESTAMPTZ,
    completed_at        TIMESTAMPTZ,
    cancelled_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 10. Booking Quotes
CREATE TABLE IF NOT EXISTS public.booking_quotes (
    quote_id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id                 BIGINT NOT NULL REFERENCES public.bookings(booking_id) ON DELETE CASCADE,
    professional_id            BIGINT NOT NULL REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE,
    quoted_amount              NUMERIC(10, 2) NOT NULL CHECK (quoted_amount > 0),
    scope_notes                TEXT,
    estimated_duration_minutes INTEGER CHECK (estimated_duration_minutes IS NULL OR estimated_duration_minutes > 0),
    valid_until                TIMESTAMPTZ,
    status                     VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'WITHDRAWN')),
    responded_at               TIMESTAMPTZ,
    created_at                 TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                 TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 11. Booking Status History
CREATE TABLE IF NOT EXISTS public.booking_status_history (
    history_id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id         BIGINT NOT NULL REFERENCES public.bookings(booking_id) ON DELETE CASCADE,
    previous_status    VARCHAR(30),
    new_status         VARCHAR(30) NOT NULL,
    changed_by_user_id BIGINT REFERENCES public.users(user_id) ON DELETE SET NULL,
    note               TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 12. Commission Rules
CREATE TABLE IF NOT EXISTS public.commission_rules (
    rule_id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id     BIGINT REFERENCES public.service_categories(category_id) ON DELETE SET NULL,
    rule_name       VARCHAR(100) NOT NULL UNIQUE,
    commission_type VARCHAR(20) NOT NULL DEFAULT 'PERCENTAGE' CHECK (commission_type IN ('PERCENTAGE', 'FLAT', 'HYBRID')),
    percentage_rate NUMERIC(5, 2) NOT NULL DEFAULT 15.00 CHECK (percentage_rate >= 0.00 AND percentage_rate <= 100.00),
    flat_fee        NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (flat_fee >= 0.00),
    min_commission  NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (min_commission >= 0.00),
    max_commission  NUMERIC(10, 2) CHECK (max_commission IS NULL OR max_commission >= min_commission),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    effective_from  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    effective_to    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 13. Payments
CREATE TABLE IF NOT EXISTS public.payments (
    payment_id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id             BIGINT NOT NULL REFERENCES public.bookings(booking_id) ON DELETE RESTRICT,
    customer_id            BIGINT NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT,
    payment_method         VARCHAR(20) NOT NULL CHECK (payment_method IN ('ONLINE', 'CASH')),
    payment_status         VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (payment_status IN ('PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED', 'CANCELLED')),
    gross_amount           NUMERIC(12, 2) NOT NULL CHECK (gross_amount >= 0.00),
    currency               CHAR(3) NOT NULL DEFAULT 'INR',
    gateway_name           VARCHAR(50),
    gateway_transaction_id VARCHAR(150),
    idempotency_key        VARCHAR(120) UNIQUE,
    paid_at                TIMESTAMPTZ,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 14. Professional Settlements
CREATE TABLE IF NOT EXISTS public.professional_settlements (
    settlement_id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    professional_id      BIGINT NOT NULL REFERENCES public.professional_profiles(professional_id) ON DELETE RESTRICT,
    settlement_reference VARCHAR(60) NOT NULL UNIQUE,
    period_start         DATE NOT NULL,
    period_end           DATE NOT NULL,
    gross_amount         NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (gross_amount >= 0.00),
    commission_deducted  NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (commission_deducted >= 0.00),
    refund_deducted      NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (refund_deducted >= 0.00),
    net_payout_amount    NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    settlement_status    VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (settlement_status IN ('PENDING', 'PROCESSING', 'PAID', 'FAILED', 'ON_HOLD')),
    payout_method        VARCHAR(40),
    payout_reference     VARCHAR(150),
    settled_at           TIMESTAMPTZ,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (period_end >= period_start)
);

-- 15. Ledger Entries
CREATE TABLE IF NOT EXISTS public.ledger_entries (
    entry_id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id         BIGINT REFERENCES public.bookings(booking_id) ON DELETE RESTRICT,
    payment_id         BIGINT REFERENCES public.payments(payment_id) ON DELETE RESTRICT,
    professional_id    BIGINT REFERENCES public.professional_profiles(professional_id) ON DELETE RESTRICT,
    settlement_id      BIGINT REFERENCES public.professional_settlements(settlement_id) ON DELETE RESTRICT,
    commission_rule_id BIGINT REFERENCES public.commission_rules(rule_id) ON DELETE SET NULL,
    entry_type         VARCHAR(35) NOT NULL CHECK (
        entry_type IN ('CUSTOMER_PAYMENT','PLATFORM_COMMISSION','PROFESSIONAL_EARNING','REFUND_DEBIT','SETTLEMENT_PAYOUT','ADJUSTMENT')
    ),
    direction          VARCHAR(10) NOT NULL CHECK (direction IN ('CREDIT', 'DEBIT')),
    amount             NUMERIC(12, 2) NOT NULL CHECK (amount >= 0.00),
    currency           CHAR(3) NOT NULL DEFAULT 'INR',
    description        TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 16. Refunds
CREATE TABLE IF NOT EXISTS public.refunds (
    refund_id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    payment_id           BIGINT NOT NULL REFERENCES public.payments(payment_id) ON DELETE RESTRICT,
    booking_id           BIGINT NOT NULL REFERENCES public.bookings(booking_id) ON DELETE RESTRICT,
    initiated_by_user_id BIGINT REFERENCES public.users(user_id) ON DELETE SET NULL,
    refund_amount        NUMERIC(12, 2) NOT NULL CHECK (refund_amount > 0.00),
    reason               TEXT NOT NULL,
    refund_status        VARCHAR(20) NOT NULL DEFAULT 'REQUESTED'
        CHECK (refund_status IN ('REQUESTED', 'APPROVED', 'PROCESSING', 'COMPLETED', 'REJECTED', 'FAILED')),
    gateway_refund_id    VARCHAR(150),
    processed_at         TIMESTAMPTZ,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 17. Reviews
CREATE TABLE IF NOT EXISTS public.reviews (
    review_id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id      BIGINT NOT NULL UNIQUE REFERENCES public.bookings(booking_id) ON DELETE CASCADE,
    customer_id     BIGINT NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT,
    professional_id BIGINT NOT NULL REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE,
    rating          SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment         TEXT,
    is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 18. Complaints
CREATE TABLE IF NOT EXISTS public.complaints (
    complaint_id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_code         VARCHAR(30)  NOT NULL UNIQUE,
    booking_id          BIGINT REFERENCES public.bookings(booking_id) ON DELETE SET NULL,
    raised_by_user_id   BIGINT NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT,
    against_user_id     BIGINT REFERENCES public.users(user_id) ON DELETE SET NULL,
    category            VARCHAR(60)  NOT NULL,
    subject             VARCHAR(200) NOT NULL,
    description         TEXT         NOT NULL,
    priority            VARCHAR(15)  NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    status              VARCHAR(20)  NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED', 'DISMISSED')),
    resolution_notes    TEXT,
    resolved_by_user_id BIGINT REFERENCES public.users(user_id) ON DELETE SET NULL,
    resolved_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 19. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
    notification_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id         BIGINT REFERENCES public.users(user_id) ON DELETE CASCADE,
    target_role     VARCHAR(20) CHECK (target_role IS NULL OR target_role IN ('ADMIN', 'CUSTOMER', 'PROFESSIONAL')),
    title           VARCHAR(200) NOT NULL,
    message         TEXT NOT NULL,
    link_url        VARCHAR(255),
    channel         VARCHAR(15) NOT NULL DEFAULT 'IN_APP' CHECK (channel IN ('IN_APP', 'PUSH', 'EMAIL', 'SMS')),
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    read_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 20. Admin Audit Logs
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
    audit_log_id  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_user_id BIGINT REFERENCES public.users(user_id) ON DELETE SET NULL,
    actor_label   VARCHAR(150) NOT NULL,
    action_type   VARCHAR(80)  NOT NULL,
    entity_type   VARCHAR(60)  NOT NULL,
    entity_id     VARCHAR(80)  NOT NULL,
    summary       TEXT         NOT NULL,
    metadata      JSONB,
    ip_address    VARCHAR(45),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
