package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.Availability;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AvailabilityRepository extends JpaRepository<Availability, Long> {
    List<Availability> findByProfessionalProfessionalIdAndIsAvailableTrue(Long professionalId);
}
