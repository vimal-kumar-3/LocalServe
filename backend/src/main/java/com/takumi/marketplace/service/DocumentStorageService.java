package com.takumi.marketplace.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.takumi.marketplace.service.storage.LocalObjectStore;
import com.takumi.marketplace.service.storage.ObjectStore;
import com.takumi.marketplace.service.storage.S3ObjectStore;
import java.io.IOException;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.Set;
import java.util.UUID;

@Service
public class DocumentStorageService {

    public static final long MAX_DOCUMENT_SIZE_BYTES = 5L * 1024 * 1024;
    public static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp", "image/svg+xml", "application/pdf"
    );

    private final ObjectStore store;

    public DocumentStorageService(
            @Value("${app.upload.dir:D:\\TAKUMI_Uploads}") String uploadDir,
            @Value("${app.upload.storage:}") String storage,
            @Value("${app.upload.require-persistent:false}") String requirePersistent,
            @Value("${app.upload.allow-ephemeral:false}") String allowEphemeral,
            @Value("${app.upload.s3.endpoint:}") String s3Endpoint,
            @Value("${app.upload.s3.region:}") String s3Region,
            @Value("${app.upload.s3.bucket:}") String s3Bucket,
            @Value("${app.upload.s3.access-key-id:}") String s3AccessKeyId,
            @Value("${app.upload.s3.secret-access-key:}") String s3SecretAccessKey
    ) {
        boolean persistentRequired = Boolean.parseBoolean(requirePersistent.trim());
        String mode = storage.trim().toLowerCase();
        if (mode.isEmpty()) {
            mode = persistentRequired ? "s3" : "local";
        }
        switch (mode) {
            case "s3" -> this.store =
                    new S3ObjectStore(s3Endpoint, s3Region, s3Bucket, s3AccessKeyId, s3SecretAccessKey);
            case "local" -> {
                if (persistentRequired && !Boolean.parseBoolean(allowEphemeral.trim())) {
                    throw new IllegalStateException(
                            "Local upload storage is temporary on this host. Use UPLOAD_STORAGE=s3, or set "
                                    + "UPLOAD_ALLOW_EPHEMERAL=true if losing uploaded documents is acceptable.");
                }
                this.store = new LocalObjectStore(uploadDir);
            }
            default -> throw new IllegalStateException("UPLOAD_STORAGE must be 'local' or 's3'.");
        }
    }

    public StoredFile storeMultipart(Long professionalId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded file must not be empty.");
        }
        String mimeType = normalizeMimeType(file.getContentType());
        if (!ALLOWED_MIME_TYPES.contains(mimeType)) {
            throw new IllegalArgumentException("Unsupported document file type: " + mimeType);
        }
        if (file.getSize() > MAX_DOCUMENT_SIZE_BYTES) {
            throw new IllegalArgumentException("Document size must not exceed 5 MB.");
        }
        try {
            return writeBytes(professionalId, file.getOriginalFilename(), mimeType, file.getBytes());
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store uploaded file.", ex);
        }
    }

    public StoredFile storeBase64OrReference(
            Long professionalId,
            String originalFilename,
            String mimeType,
            String dataUrlOrRef
    ) {
        if (dataUrlOrRef == null || dataUrlOrRef.isBlank()) {
            throw new IllegalArgumentException("Document content is missing. Please re-upload the file.");
        }
        String trimmed = dataUrlOrRef.trim();
        if (trimmed.startsWith("data:")) {
            int commaIdx = trimmed.indexOf(',');
            if (commaIdx < 0) {
                throw new IllegalArgumentException("Invalid data URL format for uploaded document.");
            }
            String header = trimmed.substring(5, commaIdx);
            String base64Part = trimmed.substring(commaIdx + 1);

            String detectedMime = header.contains(";") ? header.substring(0, header.indexOf(';')) : header;
            String effectiveMime = normalizeMimeType(
                    (mimeType != null && !mimeType.isBlank()) ? mimeType : detectedMime
            );
            if (!ALLOWED_MIME_TYPES.contains(effectiveMime)) {
                throw new IllegalArgumentException("Unsupported document file type: " + effectiveMime);
            }

            byte[] bytes;
            if (header.contains(";base64")) {
                bytes = Base64.getDecoder().decode(base64Part);
            } else {
                bytes = java.net.URLDecoder.decode(base64Part, java.nio.charset.StandardCharsets.UTF_8)
                        .getBytes(java.nio.charset.StandardCharsets.UTF_8);
            }
            if (bytes.length == 0) {
                throw new IllegalArgumentException("Uploaded document is empty.");
            }
            if (bytes.length > MAX_DOCUMENT_SIZE_BYTES) {
                throw new IllegalArgumentException("Document size must not exceed 5 MB.");
            }
            return writeBytes(professionalId, originalFilename, effectiveMime, bytes);
        }

        // Non-data-URL reference (used by automated API tests or external private keys)
        String effectiveMime = normalizeMimeType(
                (mimeType != null && !mimeType.isBlank()) ? mimeType : "application/octet-stream"
        );
        if (!"application/octet-stream".equals(effectiveMime) && !ALLOWED_MIME_TYPES.contains(effectiveMime)) {
            throw new IllegalArgumentException("Unsupported document file type: " + effectiveMime);
        }
        return new StoredFile(
                "pro-" + professionalId + "/" + UUID.randomUUID(),
                sanitizeFilename(originalFilename, effectiveMime),
                effectiveMime,
                0L
        );
    }

    public byte[] loadBytes(String storageKey) {
        if (storageKey == null || storageKey.isBlank()) {
            throw new IllegalArgumentException("Document storage key is missing.");
        }
        return store.get(storageKey);
    }

    private StoredFile writeBytes(Long professionalId, String originalFilename, String mimeType, byte[] bytes) {
        String safeName = sanitizeFilename(originalFilename, mimeType);
        String relativeKey = "pro-" + professionalId + "/" + UUID.randomUUID() + "_" + safeName;
        store.put(relativeKey, bytes, mimeType);
        return new StoredFile(relativeKey, safeName, mimeType, (long) bytes.length);
    }

    private String normalizeMimeType(String mimeType) {
        return mimeType == null ? "application/octet-stream" : mimeType.trim().toLowerCase();
    }

    private String sanitizeFilename(String filename, String mimeType) {
        String base = (filename == null || filename.isBlank()) ? "document" : Paths.get(filename).getFileName().toString();
        String cleaned = base.replaceAll("[^A-Za-z0-9._-]", "_");
        if (!cleaned.contains(".")) {
            cleaned += switch (mimeType) {
                case "application/pdf" -> ".pdf";
                case "image/jpeg" -> ".jpg";
                case "image/webp" -> ".webp";
                case "image/svg+xml" -> ".svg";
                default -> ".png";
            };
        }
        return cleaned;
    }

    public record StoredFile(String storageKey, String originalFilename, String mimeType, long fileSizeBytes) {}
}
