package com.takumi.marketplace.service.storage;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/** Stores documents on the local disk. Persistent on a developer PC, not on a Render free service. */
public class LocalObjectStore implements ObjectStore {

    private final Path rootDir;

    public LocalObjectStore(String uploadDir) {
        this.rootDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @Override
    public void put(String key, byte[] bytes, String contentType) {
        Path target = resolve(key, "Invalid target upload path.");
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, bytes);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to persist document to upload directory.", ex);
        }
    }

    @Override
    public byte[] get(String key) {
        Path resolved = resolve(key, "Invalid document storage key.");
        if (!Files.exists(resolved)) {
            throw new IllegalStateException("Stored document file was not found on disk.");
        }
        try {
            return Files.readAllBytes(resolved);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to read stored document file.", ex);
        }
    }

    private Path resolve(String key, String error) {
        Path resolved = rootDir.resolve(key).normalize();
        if (!resolved.startsWith(rootDir)) {
            throw new IllegalArgumentException(error);
        }
        return resolved;
    }
}
