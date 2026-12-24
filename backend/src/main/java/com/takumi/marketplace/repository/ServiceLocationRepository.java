package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.ServiceLocation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ServiceLocationRepository extends JpaRepository<ServiceLocation, Long> {
    List<ServiceLocation> findByProfessionalProfessionalId(Long professionalId);
}
