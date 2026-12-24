-- ============================================================================
-- TAKUMI Database Verification Queries
-- Run against database "Takumi" on PostgreSQL 18 to verify schema & integrity
-- ============================================================================

-- 1. List all public tables
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- 2. Verify all Foreign Key constraints
SELECT
    tc.table_name AS child_table,
    kcu.column_name AS child_column,
    ccu.table_name AS parent_table,
    ccu.column_name AS parent_column,
    tc.constraint_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
   AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
ORDER BY tc.table_name, tc.constraint_name;

-- 3. Verify all Indexes
SELECT tablename, indexname
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- 4. Verify initial Roles, Service Categories, and Commission Rules
SELECT role_id, role_name FROM public.roles ORDER BY role_id;
SELECT category_id, category_name, slug, starting_price, is_active FROM public.service_categories ORDER BY category_id;
SELECT rule_id, rule_name, commission_type, percentage_rate, is_active FROM public.commission_rules ORDER BY rule_id;

-- 5. Verify Haversine distance function (Indiranagar to Koramangala ~4.3 km)
SELECT ROUND(public.calculate_distance_km(12.9784, 77.6408, 12.9352, 77.6245)::numeric, 2) AS distance_km;
