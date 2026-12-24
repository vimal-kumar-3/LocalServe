package com.takumi.marketplace.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public final class AdminDtos {

    private AdminDtos() {}

    public record VerifyProfessionalRequest(
            @NotBlank(message = "Decision is required")
            @Pattern(
                regexp = "APPROVE|CORRECTION|REJECT|BLOCK|UNBLOCK",
                message = "Decision must be APPROVE, CORRECTION, REJECT, BLOCK, or UNBLOCK"
            )
            String decision,
            String note
    ) {}

    public record CreateCategoryRequest(
            @NotBlank(message = "Category name is required")
            @Size(max = 100)
            String categoryName,
            @Size(max = 80)
            String slug,
            @Size(max = 50)
            String icon,
            @NotNull
            @DecimalMin("0.00")
            BigDecimal startingPrice,
            String description
    ) {}

    public record UpdateCategoryRequest(
            @Size(max = 100)
            String categoryName,
            @DecimalMin("0.00")
            BigDecimal startingPrice,
            String description,
            Boolean isActive
    ) {}

    public record PrivateDocumentResponse(
            Long documentId,
            Long professionalId,
            String documentType,
            String originalFilename,
            String contentUrl,
            String mimeType,
            Long fileSizeBytes,
            Boolean isPrivate,
            String verificationStatus,
            String rejectionReason,
            OffsetDateTime uploadedAt
    ) {}

    public record AuditLogResponse(
            Long auditLogId,
            String actorLabel,
            String actionType,
            String entityType,
            String entityId,
            String summary,
            OffsetDateTime createdAt
    ) {}
}
