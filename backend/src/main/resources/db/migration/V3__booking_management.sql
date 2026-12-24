-- ============================================================================
-- TAKUMI Local Service Finder & Booking Marketplace
-- V3: Customer Booking Management — Bookings, Quotes & Status History
-- ============================================================================

-- 9. Bookings
CREATE TABLE IF NOT EXISTS public.bookings (
    booking_id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_number       VARCHAR(30)  NOT NULL UNIQUE,
    customer_id         BIGINT       NOT NULL,
    professional_id     BIGINT,
    category_id         BIGINT       NOT NULL,
    work_type           VARCHAR(150) NOT NULL,
    description         TEXT,
    service_address     TEXT         NOT NULL,
    landmark            VARCHAR(200),
    area                VARCHAR(150),
    postal_code         VARCHAR(10),
    latitude            NUMERIC(10, 7),
    longitude           NUMERIC(10, 7),
    scheduled_date      DATE         NOT NULL,
    time_slot           VARCHAR(50)  NOT NULL,
    start_otp           VARCHAR(10),
    otp_verified        BOOLEAN      NOT NULL DEFAULT FALSE,
    estimated_price     NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    final_price         NUMERIC(10, 2),
    status              VARCHAR(30)  NOT NULL DEFAULT 'REQUESTED',
    cancellation_reason TEXT,
    accepted_at         TIMESTAMPTZ,
    completed_at        TIMESTAMPTZ,
    cancelled_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT bookings_estimated_price_check CHECK (estimated_price >= 0),
    CONSTRAINT bookings_final_price_check CHECK (final_price IS NULL OR final_price >= 0),
    CONSTRAINT bookings_lat_lon_check CHECK (
        (latitude IS NULL OR (latitude >= -90 AND latitude <= 90))
        AND (longitude IS NULL OR (longitude >= -180 AND longitude <= 180))
    ),
    CONSTRAINT bookings_status_check CHECK (
        status IN (
            'REQUESTED',
            'QUOTED',
            'CONFIRMED',
            'ACCEPTED',
            'ON_THE_WAY',
            'ARRIVED',
            'IN_PROGRESS',
            'COMPLETED',
            'CANCELLED',
            'REJECTED'
        )
    ),
    CONSTRAINT fk_bookings_customer_id FOREIGN KEY (customer_id) REFERENCES public.users(user_id) ON DELETE RESTRICT,
    CONSTRAINT fk_bookings_professional_id FOREIGN KEY (professional_id) REFERENCES public.professional_profiles(professional_id) ON DELETE SET NULL,
    CONSTRAINT fk_bookings_category_id FOREIGN KEY (category_id) REFERENCES public.service_categories(category_id) ON DELETE RESTRICT
);

-- 10. Booking Quotes (Professional quotations & customer confirmation)
CREATE TABLE IF NOT EXISTS public.booking_quotes (
    quote_id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id                 BIGINT NOT NULL,
    professional_id            BIGINT NOT NULL,
    quoted_amount              NUMERIC(10, 2) NOT NULL,
    scope_notes                TEXT,
    estimated_duration_minutes INTEGER,
    valid_until                TIMESTAMPTZ,
    status                     VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    responded_at               TIMESTAMPTZ,
    created_at                 TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                 TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT booking_quotes_amount_check CHECK (quoted_amount > 0),
    CONSTRAINT booking_quotes_duration_check CHECK (estimated_duration_minutes IS NULL OR estimated_duration_minutes > 0),
    CONSTRAINT booking_quotes_status_check CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'WITHDRAWN')),
    CONSTRAINT fk_booking_quotes_booking_id FOREIGN KEY (booking_id) REFERENCES public.bookings(booking_id) ON DELETE CASCADE,
    CONSTRAINT fk_booking_quotes_professional_id FOREIGN KEY (professional_id) REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE
);

-- 11. Booking Status History (Immutable timeline of every state transition)
CREATE TABLE IF NOT EXISTS public.booking_status_history (
    history_id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id         BIGINT NOT NULL,
    previous_status    VARCHAR(30),
    new_status         VARCHAR(30) NOT NULL,
    changed_by_user_id BIGINT,
    note               TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_booking_status_history_booking_id FOREIGN KEY (booking_id) REFERENCES public.bookings(booking_id) ON DELETE CASCADE,
    CONSTRAINT fk_booking_status_history_user_id FOREIGN KEY (changed_by_user_id) REFERENCES public.users(user_id) ON DELETE SET NULL
);
