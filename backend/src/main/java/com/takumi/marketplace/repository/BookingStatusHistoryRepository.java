package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.BookingStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BookingStatusHistoryRepository extends JpaRepository<BookingStatusHistory, Long> {
    List<BookingStatusHistory> findByBookingBookingIdOrderByCreatedAtAsc(Long bookingId);
}
