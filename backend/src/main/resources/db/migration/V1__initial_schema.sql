-- ============================================================================
-- TAKUMI Local Service Finder & Booking Marketplace
-- V1: Initial Schema — Roles, Users, and Service Categories
-- Safe & idempotent for both existing Takumi DB and fresh installations.
-- ============================================================================

-- 1. Roles table
CREATE TABLE IF NOT EXISTS public.roles (
    role_id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_name   VARCHAR(30) NOT NULL UNIQUE,
    description TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT roles_role_name_check CHECK (role_name IN ('ADMIN', 'CUSTOMER', 'PROFESSIONAL'))
);

-- 2. Users table (preserves existing columns & data if table already exists)
CREATE TABLE IF NOT EXISTS public.users (
    user_id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    phone         VARCHAR(15)  NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT users_role_check CHECK (role IN ('CUSTOMER', 'PROFESSIONAL', 'ADMIN'))
);

ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS role_id             BIGINT,
    ADD COLUMN IF NOT EXISTS default_address     TEXT,
    ADD COLUMN IF NOT EXISTS default_area        VARCHAR(150),
    ADD COLUMN IF NOT EXISTS default_postal_code VARCHAR(10),
    ADD COLUMN IF NOT EXISTS updated_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_users_role_id'
    ) THEN
        ALTER TABLE public.users
            ADD CONSTRAINT fk_users_role_id
            FOREIGN KEY (role_id) REFERENCES public.roles(role_id)
            ON UPDATE CASCADE ON DELETE RESTRICT;
    END IF;
END $$;

-- 3. Service Categories table (preserves existing columns & data)
CREATE TABLE IF NOT EXISTS public.service_categories (
    category_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE,
    description   TEXT,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE
);

ALTER TABLE public.service_categories
    ADD COLUMN IF NOT EXISTS slug           VARCHAR(80),
    ADD COLUMN IF NOT EXISTS icon           VARCHAR(50),
    ADD COLUMN IF NOT EXISTS starting_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS created_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS updated_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'service_categories_starting_price_check'
    ) THEN
        ALTER TABLE public.service_categories
            ADD CONSTRAINT service_categories_starting_price_check CHECK (starting_price >= 0);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'service_categories_slug_key'
    ) THEN
        ALTER TABLE public.service_categories
            ADD CONSTRAINT service_categories_slug_key UNIQUE (slug);
    END IF;
END $$;
