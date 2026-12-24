-- ============================================================================
-- TAKUMI Local Service Finder & Booking Marketplace
-- V2: Professional Registration, Verification, Services, Locations & Availability
-- ============================================================================

-- 4. Professional Profiles
CREATE TABLE IF NOT EXISTS public.professional_profiles (
    professional_id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id             BIGINT NOT NULL UNIQUE,
    experience_years    INTEGER NOT NULL DEFAULT 0,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    bio                 TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT professional_profiles_experience_years_check CHECK (experience_years >= 0),
    CONSTRAINT fk_professional_profiles_user_id FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE
);

ALTER TABLE public.professional_profiles
    ADD COLUMN IF NOT EXISTS account_status    VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    ADD COLUMN IF NOT EXISTS admin_note        TEXT,
    ADD COLUMN IF NOT EXISTS profile_photo_url TEXT,
    ADD COLUMN IF NOT EXISTS average_rating    NUMERIC(3, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS total_reviews     INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS jobs_completed    INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS approved_by       BIGINT,
    ADD COLUMN IF NOT EXISTS approved_at       TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS updated_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

DO $$
BEGIN
    -- Replace narrow verification_status check if present so NEEDS_CORRECTION and BLOCKED are supported
    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'professional_profiles_verification_status_check'
    ) THEN
        ALTER TABLE public.professional_profiles
            DROP CONSTRAINT professional_profiles_verification_status_check;
    END IF;

    ALTER TABLE public.professional_profiles
        ADD CONSTRAINT professional_profiles_verification_status_check
        CHECK (verification_status IN ('PENDING', 'NEEDS_CORRECTION', 'APPROVED', 'REJECTED', 'BLOCKED'));

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'professional_profiles_account_status_check'
    ) THEN
        ALTER TABLE public.professional_profiles
            ADD CONSTRAINT professional_profiles_account_status_check
            CHECK (account_status IN ('PENDING', 'ACTIVE', 'REJECTED', 'BLOCKED'));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'professional_profiles_rating_check'
    ) THEN
        ALTER TABLE public.professional_profiles
            ADD CONSTRAINT professional_profiles_rating_check
            CHECK (average_rating >= 0.00 AND average_rating <= 5.00);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_professional_profiles_approved_by'
    ) THEN
        ALTER TABLE public.professional_profiles
            ADD CONSTRAINT fk_professional_profiles_approved_by
            FOREIGN KEY (approved_by) REFERENCES public.users(user_id) ON DELETE SET NULL;
    END IF;
END $$;

-- 5. Professional Documents (sensitive identity docs stored via private storage keys, never public URLs)
CREATE TABLE IF NOT EXISTS public.professional_documents (
    document_id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    professional_id     BIGINT NOT NULL,
    document_type       VARCHAR(50) NOT NULL,
    document_url        TEXT NOT NULL,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    uploaded_at         TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT professional_documents_verification_status_check CHECK (verification_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    CONSTRAINT fk_professional_documents_professional_id FOREIGN KEY (professional_id) REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE
);

ALTER TABLE public.professional_documents
    ADD COLUMN IF NOT EXISTS storage_key      TEXT,
    ADD COLUMN IF NOT EXISTS mime_type        VARCHAR(100),
    ADD COLUMN IF NOT EXISTS file_size_bytes  BIGINT,
    ADD COLUMN IF NOT EXISTS is_private       BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS reviewed_by      BIGINT,
    ADD COLUMN IF NOT EXISTS reviewed_at      TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
    ADD COLUMN IF NOT EXISTS updated_at       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_professional_documents_reviewed_by'
    ) THEN
        ALTER TABLE public.professional_documents
            ADD CONSTRAINT fk_professional_documents_reviewed_by
            FOREIGN KEY (reviewed_by) REFERENCES public.users(user_id) ON DELETE SET NULL;
    END IF;
END $$;

-- 6. Professional Services (Many-to-Many link with per-service pricing & availability)
CREATE TABLE IF NOT EXISTS public.professional_services (
    professional_service_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    professional_id         BIGINT NOT NULL,
    category_id             BIGINT NOT NULL,
    base_price              NUMERIC(10, 2) CHECK (base_price >= 0),
    is_available            BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_professional_services_prof_cat UNIQUE (professional_id, category_id),
    CONSTRAINT fk_professional_services_professional_id FOREIGN KEY (professional_id) REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE,
    CONSTRAINT fk_professional_services_category_id FOREIGN KEY (category_id) REFERENCES public.service_categories(category_id) ON DELETE RESTRICT
);

ALTER TABLE public.professional_services
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 7. Service Locations (WGS84 coordinates + service radius for distance search)
CREATE TABLE IF NOT EXISTS public.service_locations (
    location_id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    professional_id BIGINT NOT NULL,
    city            VARCHAR(100) NOT NULL,
    state           VARCHAR(100) NOT NULL,
    area            VARCHAR(150),
    postal_code     VARCHAR(10),
    latitude        NUMERIC(10, 7),
    longitude       NUMERIC(10, 7),
    CONSTRAINT fk_service_locations_professional_id FOREIGN KEY (professional_id) REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE
);

ALTER TABLE public.service_locations
    ADD COLUMN IF NOT EXISTS service_radius_km NUMERIC(5, 2) NOT NULL DEFAULT 10.00,
    ADD COLUMN IF NOT EXISTS is_primary        BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS created_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS updated_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'service_locations_radius_check'
    ) THEN
        ALTER TABLE public.service_locations
            ADD CONSTRAINT service_locations_radius_check CHECK (service_radius_km > 0 AND service_radius_km <= 200);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'service_locations_lat_lon_check'
    ) THEN
        ALTER TABLE public.service_locations
            ADD CONSTRAINT service_locations_lat_lon_check CHECK (
                (latitude IS NULL OR (latitude >= -90 AND latitude <= 90))
                AND (longitude IS NULL OR (longitude >= -180 AND longitude <= 180))
            );
    END IF;
END $$;

-- 8. Availability (Recurring weekly or date-specific slots)
CREATE TABLE IF NOT EXISTS public.availability (
    availability_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    professional_id BIGINT NOT NULL,
    day_of_week     SMALLINT,
    specific_date   DATE,
    start_time      TIME NOT NULL,
    end_time        TIME NOT NULL,
    is_available    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT availability_day_of_week_check CHECK (day_of_week IS NULL OR (day_of_week >= 0 AND day_of_week <= 6)),
    CONSTRAINT availability_day_or_date_check CHECK (day_of_week IS NOT NULL OR specific_date IS NOT NULL),
    CONSTRAINT availability_time_window_check CHECK (end_time > start_time),
    CONSTRAINT fk_availability_professional_id FOREIGN KEY (professional_id) REFERENCES public.professional_profiles(professional_id) ON DELETE CASCADE
);
