package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByBookingBookingId(Long bookingId);
    List<Payment> findByBookingBookingIdOrderByCreatedAtDesc(Long bookingId);
    List<Payment> findAllByOrderByCreatedAtDesc();
    List<Payment> findByPaymentMethodOrderByCreatedAtDesc(String paymentMethod);
    List<Payment> findByPaymentStatusOrderByCreatedAtDesc(String paymentStatus);
    Optional<Payment> findByIdempotencyKey(String idempotencyKey);
    boolean existsByUtrNumberIgnoreCase(String utrNumber);
}
