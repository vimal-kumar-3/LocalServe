package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.CommissionRule;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CommissionRuleRepository extends JpaRepository<CommissionRule, Long> {
    Optional<CommissionRule> findFirstByCategoryCategoryIdAndIsActiveTrueOrderByEffectiveFromDesc(Long categoryId);
    Optional<CommissionRule> findFirstByCategoryIsNullAndIsActiveTrueOrderByEffectiveFromDesc();
}
