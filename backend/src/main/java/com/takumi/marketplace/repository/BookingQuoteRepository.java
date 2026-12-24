package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.BookingQuote;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BookingQuoteRepository extends JpaRepository<BookingQuote, Long> {
    List<BookingQuote> findByBookingBookingIdOrderByCreatedAtDesc(Long bookingId);
}
