package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.ProfessionalSettlement;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProfessionalSettlementRepository extends JpaRepository<ProfessionalSettlement, Long> {
    List<ProfessionalSettlement> findByProfessionalProfessionalIdOrderByPeriodEndDesc(Long professionalId);
    List<ProfessionalSettlement> findAllByOrderByCreatedAtDesc();
}
