package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.ProfessionalService;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProfessionalServiceRepository extends JpaRepository<ProfessionalService, Long> {
    List<ProfessionalService> findByProfessionalProfessionalId(Long professionalId);
    List<ProfessionalService> findByCategoryCategoryIdAndIsAvailableTrue(Long categoryId);
}
