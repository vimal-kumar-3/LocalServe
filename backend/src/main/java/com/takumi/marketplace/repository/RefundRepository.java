package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.Refund;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RefundRepository extends JpaRepository<Refund, Long> {
    List<Refund> findByPaymentPaymentId(Long paymentId);
}
