package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.ServiceCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ServiceCategoryRepository extends JpaRepository<ServiceCategory, Long> {
    List<ServiceCategory> findByIsActiveTrueOrderByCategoryIdAsc();
    Optional<ServiceCategory> findBySlug(String slug);
    Optional<ServiceCategory> findByCategoryNameIgnoreCase(String categoryName);
}
