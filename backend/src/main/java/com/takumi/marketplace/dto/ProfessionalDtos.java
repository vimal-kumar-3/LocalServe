package com.takumi.marketplace.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public final class ProfessionalDtos {

    private ProfessionalDtos() {}

    public record DocumentSubmissionRequest(
            @NotBlank(message = "Document type is required")
            @Size(max = 50)
            String documentType,

            @NotBlank(message = "Document content is required")
            String documentUrl,

            String storageKey,
            String originalFilename,
            String mimeType,
            Long fileSizeBytes
    ) {}

    public record RegisterProfessionalRequest(
            @NotBlank(message = "Full name is required")
            @Size(max = 100)
            String fullName,

            @NotBlank(message = "Email is required")
            @Email
            @Size(max = 150)
            String email,

            @NotBlank(message = "Phone is required")
            @Size(min = 10, max = 15)
            String phone,

            @NotBlank(message = "Password is required")
            @Size(min = 6, max = 100)
            String password,

            @NotNull(message = "Category ID is required")
            Long categoryId,

            @NotNull
            @Min(0)
            Integer experienceYears,

            @DecimalMin("0.00")
            BigDecimal basePrice,

            @NotBlank(message = "City is required")
            @Size(max = 100)
            String city,

            @NotBlank(message = "State is required")
            @Size(max = 100)
            String state,

            @Size(max = 150)
            String area,

            @Size(max = 10)
            String postalCode,

            BigDecimal latitude,
            BigDecimal longitude,

            @DecimalMin("1.00")
            @DecimalMax("200.00")
            BigDecimal serviceRadiusKm,

            String bio,

            @Valid
            @NotEmpty(message = "At least one verification document is required")
            List<DocumentSubmissionRequest> documents
    ) {}

    public record UpdateProfessionalProfileRequest(
            @Size(max = 100)
            String fullName,
            @Size(min = 10, max = 15)
            String phone,
            @Min(0)
            Integer experienceYears,
            String bio,
            String profilePhotoUrl,
            @DecimalMin("0.00")
            BigDecimal basePrice,
            Boolean isAvailable,
            String city,
            String state,
            String area,
            String postalCode,
            BigDecimal latitude,
            BigDecimal longitude,
            @DecimalMin("1.00")
            @DecimalMax("200.00")
            BigDecimal serviceRadiusKm
    ) {}

    public record ResubmitApplicationRequest(
            @Min(0)
            Integer experienceYears,
            String bio,
            String area,
            String postalCode,
            @Valid
            List<DocumentSubmissionRequest> documents
    ) {}

    public record ProfessionalProfileResponse(
            Long professionalId,
            Long userId,
            String fullName,
            String email,
            String phone,
            String tradeSlug,
            String categoryName,
            String area,
            String postalCode,
            Integer experienceYears,
            String verificationStatus,
            String accountStatus,
            String bio,
            String adminNote,
            String profilePhotoUrl,
            BigDecimal averageRating,
            Integer totalReviews,
            Integer jobsCompleted,
            OffsetDateTime createdAt
    ) {}
}
