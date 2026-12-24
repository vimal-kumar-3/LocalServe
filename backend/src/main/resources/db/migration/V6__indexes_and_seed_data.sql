-- ============================================================================
-- TAKUMI Local Service Finder & Booking Marketplace
-- V6: Functions, Triggers, Performance Indexes & Initial Seed Data
-- ============================================================================

-- 1. Automatic updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach updated_at triggers safely
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'users',
        'service_categories',
        'professional_profiles',
        'professional_documents',
        'professional_services',
        'service_locations',
        'availability',
        'bookings',
        'booking_quotes',
        'commission_rules',
        'payments',
        'professional_settlements',
        'refunds',
        'reviews',
        'complaints'
    ]
    LOOP
        IF NOT EXISTS (
            SELECT 1 FROM pg_trigger WHERE tgname = 'trg_' || tbl || '_updated_at'
        ) THEN
            EXECUTE format(
                'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column()',
                tbl, tbl
            );
        END IF;
    END LOOP;
END $$;

-- 2. Haversine Distance Function in Kilometers (zero-extension PostgreSQL 18 compatible)
--    If PostGIS is later installed, see docs/DATABASE_SETUP.md for optional GEOGRAPHY GIST upgrade.
CREATE OR REPLACE FUNCTION public.calculate_distance_km(
    lat1 DOUBLE PRECISION,
    lon1 DOUBLE PRECISION,
    lat2 DOUBLE PRECISION,
    lon2 DOUBLE PRECISION
) RETURNS DOUBLE PRECISION AS $$
DECLARE
    r CONSTANT DOUBLE PRECISION := 6371.0;
    dlat DOUBLE PRECISION;
    dlon DOUBLE PRECISION;
    a DOUBLE PRECISION;
BEGIN
    IF lat1 IS NULL OR lon1 IS NULL OR lat2 IS NULL OR lon2 IS NULL THEN
        RETURN NULL;
    END IF;
    dlat := radians(lat2 - lat1);
    dlon := radians(lon2 - lon1);
    a := power(sin(dlat / 2.0), 2)
       + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(dlon / 2.0), 2);
    RETURN 2.0 * r * asin(least(1.0, sqrt(a)));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 3. Performance & Search Indexes
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON public.users(is_active);

CREATE INDEX IF NOT EXISTS idx_prof_profiles_approved_active
    ON public.professional_profiles(verification_status, account_status, experience_years DESC, average_rating DESC)
    WHERE verification_status = 'APPROVED' AND account_status = 'ACTIVE';

CREATE INDEX IF NOT EXISTS idx_prof_docs_prof_status
    ON public.professional_documents(professional_id, verification_status);

CREATE INDEX IF NOT EXISTS idx_prof_services_cat_avail_price
    ON public.professional_services(category_id, is_available, base_price);

CREATE INDEX IF NOT EXISTS idx_service_locations_prof_primary
    ON public.service_locations(professional_id, is_primary);

CREATE INDEX IF NOT EXISTS idx_service_locations_city_area_pin
    ON public.service_locations(city, area, postal_code);

CREATE INDEX IF NOT EXISTS idx_service_locations_coords
    ON public.service_locations(latitude, longitude)
    WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_availability_prof_day
    ON public.availability(professional_id, day_of_week, specific_date);

CREATE INDEX IF NOT EXISTS idx_bookings_customer_created
    ON public.bookings(customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_professional_status
    ON public.bookings(professional_id, status, scheduled_date);

CREATE INDEX IF NOT EXISTS idx_bookings_category_status
    ON public.bookings(category_id, status, scheduled_date);

CREATE INDEX IF NOT EXISTS idx_booking_quotes_booking_status
    ON public.booking_quotes(booking_id, status);

CREATE INDEX IF NOT EXISTS idx_booking_status_history_booking_created
    ON public.booking_status_history(booking_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_payments_booking_status
    ON public.payments(booking_id, payment_status);

CREATE INDEX IF NOT EXISTS idx_ledger_entries_booking_prof
    ON public.ledger_entries(booking_id, professional_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_settlements_prof_status
    ON public.professional_settlements(professional_id, settlement_status);

CREATE INDEX IF NOT EXISTS idx_refunds_payment_status
    ON public.refunds(payment_id, refund_status);

CREATE INDEX IF NOT EXISTS idx_reviews_professional_visible
    ON public.reviews(professional_id, is_visible, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_complaints_status_priority
    ON public.complaints(status, priority, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
    ON public.notifications(user_id, is_read, created_at DESC)
    WHERE is_read = FALSE;

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_entity_created
    ON public.admin_audit_logs(entity_type, entity_id, created_at DESC);

-- 4. Conflict-Safe Initial Reference Data (NO fake customers or professionals)
INSERT INTO public.roles (role_name, description) VALUES
    ('ADMIN', 'Platform administrator with verification, catalog, and audit permissions'),
    ('CUSTOMER', 'Homeowner or customer requesting and booking local services'),
    ('PROFESSIONAL', 'Verified local trade professional offering services')
ON CONFLICT (role_name) DO NOTHING;

-- Backfill role_id for any pre-existing users
UPDATE public.users u
SET role_id = r.role_id
FROM public.roles r
WHERE u.role_id IS NULL AND u.role = r.role_name;

INSERT INTO public.service_categories (category_name, slug, icon, starting_price, description, is_active) VALUES
    ('Electrician', 'electrician', 'zap',        249.00, 'Safe wiring checks, switchboards, fans, light fixtures, and everyday power fixes.', TRUE),
    ('Plumber',     'plumber',     'droplets',   229.00, 'Leak repairs, taps, bathroom fittings, clogged drains, and water-line maintenance.', TRUE),
    ('Carpenter',   'carpenter',   'hammer',     299.00, 'Door alignment, hinges, shelves, locks, furniture assembly, and careful woodwork.', TRUE),
    ('Painter',     'painter',     'paintbrush', 499.00, 'Patch touch-ups, damp-wall prep, single rooms, doors, and tidy interior repainting.', TRUE),
    ('AC Repair',   'ac-repair',   'wind',       399.00, 'Routine filter cleaning, cooling checks, drainage fixes, and seasonal AC servicing.', TRUE)
ON CONFLICT (category_name) DO UPDATE SET
    slug           = COALESCE(public.service_categories.slug, EXCLUDED.slug),
    icon           = COALESCE(public.service_categories.icon, EXCLUDED.icon),
    starting_price = CASE
        WHEN public.service_categories.starting_price = 0 THEN EXCLUDED.starting_price
        ELSE public.service_categories.starting_price
    END,
    description    = COALESCE(public.service_categories.description, EXCLUDED.description);

INSERT INTO public.commission_rules (category_id, rule_name, commission_type, percentage_rate, flat_fee, min_commission, is_active) VALUES
    (NULL, 'DEFAULT_PLATFORM_COMMISSION', 'PERCENTAGE', 15.00, 0.00, 0.00, TRUE)
ON CONFLICT (rule_name) DO NOTHING;
