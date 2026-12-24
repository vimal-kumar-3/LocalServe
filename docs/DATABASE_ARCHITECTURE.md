# TAKUMI — PostgreSQL 18 Database Architecture

## 1. Overview
TAKUMI uses a normalized, relational **PostgreSQL 18** database (`Takumi`) integrated with **Java Spring Boot 3.4 + Spring Data JPA + Flyway**.

- **Primary Keys**: `BIGINT GENERATED ALWAYS AS IDENTITY` across all 20 tables.
- **Monetary Precision**: `NUMERIC(10,2)` for service/booking prices and `NUMERIC(12,2)` for payments, ledger entries, settlements, and refunds.
- **Timestamps**: `TIMESTAMPTZ` (UTC-normalized) with automatic `updated_at` triggers.
- **Security**: Passwords are stored as BCrypt hashes (`password_hash`); sensitive identity documents are flagged `is_private = TRUE` with private `storage_key` references.

## 2. Complete Table Inventory (20 Tables)

### User & Authentication
1. **`roles`**: Canonical role catalog (`ADMIN`, `CUSTOMER`, `PROFESSIONAL`).
2. **`users`**: User accounts, BCrypt `password_hash`, contact details, default address/area/PIN, and `role_id` FK.

### Professional Registration & Verification
3. **`professional_profiles`**: Experience years, `verification_status` (`PENDING`, `NEEDS_CORRECTION`, `APPROVED`, `REJECTED`, `BLOCKED`), `account_status` (`PENDING`, `ACTIVE`, `REJECTED`, `BLOCKED`), `average_rating`, `jobs_completed`, and admin approval metadata.
4. **`professional_documents`**: Private identity & certificate references (`storage_key`, `mime_type`, `is_private`, `reviewed_by`, `rejection_reason`).
5. **`service_categories`**: Service catalog (`Electrician`, `Plumber`, `Carpenter`, `Painter`, `AC Repair`), `slug`, `starting_price`, `is_active`.
6. **`professional_services`**: Many-to-many mapping between professionals and categories with per-service `base_price` and `is_available`.
7. **`service_locations`**: City, state, area, postal code, WGS84 `latitude`/`longitude`, `service_radius_km`, `is_primary`.
8. **`availability`**: Weekly (`day_of_week` 0–6) or date-specific (`specific_date`) time windows (`start_time` < `end_time`).

### Customer Booking Management
9. **`bookings`**: Service tickets (`ticket_number`), customer/professional/category FKs, address & coordinates, `scheduled_date`, `time_slot`, `start_otp`, `otp_verified`, `estimated_price`, `final_price`, and constrained `status` lifecycle.
10. **`booking_quotes`**: Professional price quotations (`quoted_amount`, `scope_notes`, `estimated_duration_minutes`, `status`).
11. **`booking_status_history`**: Immutable audit timeline of every booking state transition.

### Payment & Commission
12. **`commission_rules`**: Category-specific or default platform commission rules (`PERCENTAGE`, `FLAT`, `HYBRID`) with min/max bounds.
13. **`payments`**: Online & Cash payment records (`payment_method`, `payment_status`, `gross_amount`, `idempotency_key`).
14. **`professional_settlements`**: Periodic payout batches to professionals (`gross_amount`, `commission_deducted`, `refund_deducted`, `net_payout_amount`, `settlement_status`).
15. **`ledger_entries`**: Immutable financial ledger (`CUSTOMER_PAYMENT`, `PLATFORM_COMMISSION`, `PROFESSIONAL_EARNING`, `REFUND_DEBIT`, `SETTLEMENT_PAYOUT`, `ADJUSTMENT`).
16. **`refunds`**: Refund requests and processing status linked to `payments` and `bookings`.

### Customer Trust & Support
17. **`reviews`**: One verified customer review per booking (`rating` 1–5, `comment`).
18. **`complaints`**: Support & dispute tickets (`ticket_code`, `priority`, `status`, `resolution_notes`).
19. **`notifications`**: In-app, push, email, and SMS notifications with unread partial index.

### Administration
20. **`admin_audit_logs`**: Immutable operational audit trail with `JSONB` metadata.

## 3. Location & Distance Search
- **Out-of-the-box PostgreSQL 18 support**: `public.calculate_distance_km(lat1, lon1, lat2, lon2)` implements the Haversine formula in PL/pgSQL (`IMMUTABLE`), requiring **no external extensions**.
- **Customer Discovery Rules**: `ProfessionalProfileRepository.searchApprovedProfessionals` filters strictly on `verification_status = 'APPROVED' AND account_status = 'ACTIVE'`, `is_available = TRUE`, `maxDistanceKm` (bounded by the professional's `service_radius_km`), `maxPrice`, and `minExperience`.
- **Optional PostGIS Upgrade**: When PostGIS is installed, run [optional_postgis_upgrade.sql](file:///D:/Main_Desktop/Local_services_Group_project/TAKUMI/database/optional_postgis_upgrade.sql) to add `GEOGRAPHY(Point, 4326)` columns and GIST spatial indexes.
