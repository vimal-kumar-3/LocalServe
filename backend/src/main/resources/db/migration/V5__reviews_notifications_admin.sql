-- ============================================================================
-- TAKUMI Local Service Finder & Booking Marketplace
-- V5: Customer Trust, Support & Administration — Reviews, Complaints,
--     Notifications & Admin Audit Logs
-- ============================================================================

-- 17. Reviews (One review per completed booking)
CREATE TABLE IF NOT EXISTS public.reviews (
    review_id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id      BIGINT   NOT NULL UNIQUE,
    customer_id     BIGINT   NOT NULL,
    professional_id BIGINT   NOT NULL,
    rating          SMALLINT NOT NULL,
    comment         TEXT,
    is_visible      BOOLEAN  NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT reviews_rating_check CHECK (rating >= 1 AND rating <= 5),
    CONSTRAINT fk_reviews_booking_id FOREIGN KEY (booking_id) REFERENCES public.bookings(booking_id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_customer_id FOREIGN KEY (customer_id) REFERENCES public.users(user_id) ON DELETE RESTRICT,
    CONSTRAINT fk_reviews_professional_id FOREIGN KEY (professional_id) REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE
);

-- 18. Complaints (Support & Dispute Resolution)
CREATE TABLE IF NOT EXISTS public.complaints (
    complaint_id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_code         VARCHAR(30)  NOT NULL UNIQUE,
    booking_id          BIGINT,
    raised_by_user_id   BIGINT       NOT NULL,
    against_user_id     BIGINT,
    category            VARCHAR(60)  NOT NULL,
    subject             VARCHAR(200) NOT NULL,
    description         TEXT         NOT NULL,
    priority            VARCHAR(15)  NOT NULL DEFAULT 'MEDIUM',
    status              VARCHAR(20)  NOT NULL DEFAULT 'OPEN',
    resolution_notes    TEXT,
    resolved_by_user_id BIGINT,
    resolved_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT complaints_priority_check CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    CONSTRAINT complaints_status_check CHECK (status IN ('OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED', 'DISMISSED')),
    CONSTRAINT fk_complaints_booking_id FOREIGN KEY (booking_id) REFERENCES public.bookings(booking_id) ON DELETE SET NULL,
    CONSTRAINT fk_complaints_raised_by FOREIGN KEY (raised_by_user_id) REFERENCES public.users(user_id) ON DELETE RESTRICT,
    CONSTRAINT fk_complaints_against_user FOREIGN KEY (against_user_id) REFERENCES public.users(user_id) ON DELETE SET NULL,
    CONSTRAINT fk_complaints_resolved_by FOREIGN KEY (resolved_by_user_id) REFERENCES public.users(user_id) ON DELETE SET NULL
);

-- 19. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
    notification_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id         BIGINT,
    target_role     VARCHAR(20),
    title           VARCHAR(200) NOT NULL,
    message         TEXT         NOT NULL,
    link_url        VARCHAR(255),
    channel         VARCHAR(15)  NOT NULL DEFAULT 'IN_APP',
    is_read         BOOLEAN      NOT NULL DEFAULT FALSE,
    read_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT notifications_role_check CHECK (target_role IS NULL OR target_role IN ('ADMIN', 'CUSTOMER', 'PROFESSIONAL')),
    CONSTRAINT notifications_channel_check CHECK (channel IN ('IN_APP', 'PUSH', 'EMAIL', 'SMS')),
    CONSTRAINT fk_notifications_user_id FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE
);

-- 20. Admin Audit Logs (Immutable operational & compliance audit trail)
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
    audit_log_id  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_user_id BIGINT,
    actor_label   VARCHAR(150) NOT NULL,
    action_type   VARCHAR(80)  NOT NULL,
    entity_type   VARCHAR(60)  NOT NULL,
    entity_id     VARCHAR(80)  NOT NULL,
    summary       TEXT         NOT NULL,
    metadata      JSONB,
    ip_address    VARCHAR(45),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_admin_audit_logs_actor_user_id FOREIGN KEY (actor_user_id) REFERENCES public.users(user_id) ON DELETE SET NULL
);
