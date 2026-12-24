package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.Complaint;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    List<Complaint> findByStatusOrderByCreatedAtDesc(String status);
}
