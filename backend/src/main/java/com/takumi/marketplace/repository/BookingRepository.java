package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.Booking;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    Optional<Booking> findByTicketNumber(String ticketNumber);
    List<Booking> findByCustomerUserIdOrderByCreatedAtDesc(Long customerId);
    List<Booking> findByProfessionalProfessionalIdOrderByScheduledDateAsc(Long professionalId);
    List<Booking> findByCategoryCategoryIdAndStatusOrderByCreatedAtDesc(Long categoryId, String status);
    List<Booking> findAllByOrderByCreatedAtDesc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.bookingId = :id")
    Optional<Booking> findByIdForUpdate(@Param("id") Long id);
}
