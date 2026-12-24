-- ============================================================================
-- TAKUMI Optional PostGIS Upgrade Script
-- Prerequisite: Install PostGIS for PostgreSQL 18 via Stack Builder first.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;

ALTER TABLE public.service_locations
    ADD COLUMN IF NOT EXISTS geog GEOGRAPHY(Point, 4326);

ALTER TABLE public.bookings
    ADD COLUMN IF NOT EXISTS geog GEOGRAPHY(Point, 4326);

UPDATE public.service_locations
SET geog = ST_SetSRID(ST_MakePoint(longitude::double precision, latitude::double precision), 4326)::geography
WHERE latitude IS NOT NULL AND longitude IS NOT NULL AND geog IS NULL;

UPDATE public.bookings
SET geog = ST_SetSRID(ST_MakePoint(longitude::double precision, latitude::double precision), 4326)::geography
WHERE latitude IS NOT NULL AND longitude IS NOT NULL AND geog IS NULL;

CREATE INDEX IF NOT EXISTS idx_service_locations_geog_gist
    ON public.service_locations USING GIST (geog);

CREATE INDEX IF NOT EXISTS idx_bookings_geog_gist
    ON public.bookings USING GIST (geog);
