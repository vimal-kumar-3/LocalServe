-- ============================================================================
-- TAKUMI Local Service Finder & Booking Marketplace
-- V8: Persistent Private Document Storage Metadata (original_filename)
-- ============================================================================

ALTER TABLE public.professional_documents
    ADD COLUMN IF NOT EXISTS original_filename VARCHAR(255);
