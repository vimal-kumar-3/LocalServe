package com.takumi.marketplace.config;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;

/** Rules that production configuration must satisfy. Error messages never include secret values. */
public final class ProductionSettings {

    private ProductionSettings() {
    }

    public static void validate(String allowedOriginsCsv, String jwtSecret) {
        List<String> origins = Arrays.stream(String.valueOf(allowedOriginsCsv == null ? "" : allowedOriginsCsv).split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        if (origins.isEmpty()) {
            throw new IllegalStateException("Set FRONTEND_URL to the deployed frontend origin.");
        }
        for (String origin : origins) {
            if (!isPublicHttpsOrigin(origin)) {
                throw new IllegalStateException(
                        "Production CORS origins must be exact https origins without wildcards: " + origin);
            }
        }
        if (jwtSecret == null || jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32
                || jwtSecret.startsWith("replace_with") || jwtSecret.startsWith("<")) {
            throw new IllegalStateException("JWT_SECRET must be a random value of at least 32 bytes.");
        }
    }

    private static boolean isPublicHttpsOrigin(String origin) {
        if (origin.contains("*")) {
            return false;
        }
        try {
            URI uri = URI.create(origin);
            String host = uri.getHost();
            String path = uri.getPath();
            return "https".equals(uri.getScheme()) && host != null
                    && !host.equals("localhost") && !host.equals("127.0.0.1")
                    && (path == null || path.isEmpty() || path.equals("/"))
                    && uri.getQuery() == null && uri.getFragment() == null;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
