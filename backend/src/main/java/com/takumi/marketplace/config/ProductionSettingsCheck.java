package com.takumi.marketplace.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** Stops startup when the production profile is active but unsafely configured. */
@Component
@Profile("production")
public class ProductionSettingsCheck {

    public ProductionSettingsCheck(
            @Value("${app.cors.allowed-origins}") String allowedOrigins,
            @Value("${app.jwt.secret}") String jwtSecret
    ) {
        ProductionSettings.validate(allowedOrigins, jwtSecret);
    }
}
