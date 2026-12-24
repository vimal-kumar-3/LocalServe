package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.ProfessionalProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ProfessionalProfileRepository extends JpaRepository<ProfessionalProfile, Long> {

    Optional<ProfessionalProfile> findByUserUserId(Long userId);

    List<ProfessionalProfile> findByVerificationStatusAndAccountStatus(String verificationStatus, String accountStatus);
    List<ProfessionalProfile> findByVerificationStatusOrderByCreatedAtDesc(String verificationStatus);
    List<ProfessionalProfile> findAllByOrderByCreatedAtDesc();

    /**
     * Native distance-based discovery query returning ONLY APPROVED & ACTIVE professionals
     * filtered by category, max distance (km), max base price, and minimum experience years.
     */
    @Query(value = """
        SELECT
            pp.professional_id AS professionalId,
            u.full_name AS fullName,
            pp.experience_years AS experienceYears,
            pp.average_rating AS averageRating,
            pp.jobs_completed AS jobsCompleted,
            ps.base_price AS basePrice,
            sc.category_name AS categoryName,
            sl.city AS city,
            sl.area AS area,
            sl.postal_code AS postalCode,
            ROUND(public.calculate_distance_km(:lat, :lon, sl.latitude::double precision, sl.longitude::double precision)::numeric, 2) AS distanceKm
        FROM public.professional_profiles pp
        JOIN public.users u ON u.user_id = pp.user_id AND u.is_active = TRUE
        JOIN public.professional_services ps ON ps.professional_id = pp.professional_id AND ps.is_available = TRUE
        JOIN public.service_categories sc ON sc.category_id = ps.category_id AND sc.is_active = TRUE
        JOIN public.service_locations sl ON sl.professional_id = pp.professional_id AND sl.is_primary = TRUE
        WHERE pp.verification_status = 'APPROVED'
          AND pp.account_status = 'ACTIVE'
          AND (:categoryId IS NULL OR sc.category_id = :categoryId)
          AND (:minExperience IS NULL OR pp.experience_years >= :minExperience)
          AND (:maxPrice IS NULL OR ps.base_price <= :maxPrice)
          AND (
              :lat IS NULL OR :lon IS NULL OR :maxDistanceKm IS NULL
              OR public.calculate_distance_km(:lat, :lon, sl.latitude::double precision, sl.longitude::double precision)
                 <= LEAST(:maxDistanceKm, sl.service_radius_km::double precision)
          )
        ORDER BY distanceKm ASC NULLS LAST, pp.average_rating DESC, pp.experience_years DESC
        """, nativeQuery = true)
    List<ProfessionalSearchProjection> searchApprovedProfessionals(
        @Param("categoryId") Long categoryId,
        @Param("lat") Double latitude,
        @Param("lon") Double longitude,
        @Param("maxDistanceKm") Double maxDistanceKm,
        @Param("maxPrice") BigDecimal maxPrice,
        @Param("minExperience") Integer minExperience
    );
}
