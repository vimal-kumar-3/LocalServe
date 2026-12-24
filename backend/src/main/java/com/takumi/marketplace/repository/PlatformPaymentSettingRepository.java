package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.PlatformPaymentSetting;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PlatformPaymentSettingRepository extends JpaRepository<PlatformPaymentSetting, Long> {
    Optional<PlatformPaymentSetting> findFirstByIsActiveTrueOrderBySettingIdDesc();
}
