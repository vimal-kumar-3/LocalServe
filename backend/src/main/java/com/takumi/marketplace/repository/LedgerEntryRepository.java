package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.LedgerEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, Long> {
    List<LedgerEntry> findByBookingBookingIdOrderByCreatedAtAsc(Long bookingId);
    List<LedgerEntry> findByProfessionalProfessionalIdOrderByCreatedAtDesc(Long professionalId);
    boolean existsByPaymentPaymentIdAndEntryType(Long paymentId, String entryType);
}
