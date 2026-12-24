package com.takumi.marketplace;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.takumi.marketplace.config.ProductionSettings;
import com.takumi.marketplace.service.DocumentStorageService;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class DeploymentConfigTest {

    private static final String SECRET = "test-only-secret-value-of-32-bytes-or-more";

    @TempDir Path dir;

    private DocumentStorageService storage(String mode, String persistent, String ephemeral) {
        return new DocumentStorageService(dir.toString(), mode, persistent, ephemeral, "", "", "", "", "");
    }

    @Test
    void localStorageRoundTripsAndBlocksTraversal() {
        DocumentStorageService service = storage("", "false", "false");
        DocumentStorageService.StoredFile file =
                service.storeBase64OrReference(1L, "id.png", "image/png", "data:image/png;base64,AQID");
        assertArrayEquals(new byte[] {1, 2, 3}, service.loadBytes(file.storageKey()));
        assertThrows(IllegalArgumentException.class, () -> service.loadBytes("../outside"));
    }

    @Test
    void productionNeverFallsBackToTemporaryStorageSilently() {
        assertThrows(IllegalStateException.class, () -> storage("", "true", "false"));
        assertThrows(IllegalStateException.class, () -> storage("local", "true", ""));
        assertThrows(IllegalStateException.class, () -> storage("s3", "true", "false"));
        assertDoesNotThrow(() -> storage("local", "true", "true"));
    }

    @Test
    void productionRequiresExactHttpsOriginsAndRealSecret() {
        assertDoesNotThrow(() -> ProductionSettings.validate("https://takumi-frontend.onrender.com", SECRET));
        for (String bad : new String[] {"", "*", "https://*.onrender.com", "http://example.com",
                "https://localhost:5173", "https://example.com/app"}) {
            assertThrows(IllegalStateException.class, () -> ProductionSettings.validate(bad, SECRET));
        }
        assertThrows(IllegalStateException.class,
                () -> ProductionSettings.validate("https://a.example", "short"));
    }
}
