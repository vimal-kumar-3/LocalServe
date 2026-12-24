package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    Optional<Review> findByBookingBookingId(Long bookingId);
    boolean existsByBookingBookingId(Long bookingId);
    List<Review> findByProfessionalProfessionalIdAndIsVisibleTrueOrderByCreatedAtDesc(Long professionalId);
}
