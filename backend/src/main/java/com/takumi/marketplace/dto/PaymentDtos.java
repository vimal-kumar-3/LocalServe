package com.takumi.marketplace.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public final class PaymentDtos {

    private PaymentDtos() {}

    public record CashPaymentRequest(
            @NotNull(message = "Amount is required")
            @DecimalMin(value = "1.00", message = "Amount must be at least ₹1.00")
            BigDecimal amount
    ) {}

    public record UpiPaymentRequest(
            @NotNull(message = "Amount is required")
            @DecimalMin(value = "1.00", message = "Amount must be at least ₹1.00")
            BigDecimal amount,

            @NotBlank(message = "UTR / Transaction ID is required")
            @Size(min = 6, max = 100, message = "UTR / Transaction ID must be 6 to 100 characters")
            @Pattern(regexp = "^[A-Za-z0-9_\\-]+$", message = "UTR / Transaction ID may only contain letters, numbers, hyphens, or underscores")
            String utrNumber,

            String screenshotUrl
    ) {}

    public record VerifyUpiPaymentRequest(
            @NotBlank(message = "Decision is required")
            @Pattern(regexp = "APPROVE|REJECT", message = "Decision must be APPROVE or REJECT")
            String decision,
            String rejectionReason
    ) {}

    public record UpiSettingsRequest(
            @NotBlank(message = "UPI ID is required")
            @Size(max = 120)
            String upiId,

            @NotBlank(message = "Payee name is required")
            @Size(max = 120)
            String payeeName,

            @NotBlank(message = "QR code image is required")
            String qrImageUrl,

            String instructions
    ) {}

    public record UpiSettingsResponse(
            boolean configured,
            String upiId,
            String payeeName,
            String qrImageUrl,
            String instructions,
            OffsetDateTime updatedAt
    ) {}

    public record PaymentDetailResponse(
            Long paymentId,
            Long bookingId,
            String ticketNumber,
            Long customerId,
            String customerName,
            Long professionalId,
            String professionalName,
            String paymentMethod,
            String paymentStatus,
            BigDecimal grossAmount,
            BigDecimal commissionAmount,
            BigDecimal professionalAmount,
            String currency,
            String utrNumber,
            String screenshotUrl,
            String rejectionReason,
            OffsetDateTime paidAt,
            OffsetDateTime collectedAt,
            OffsetDateTime verifiedAt,
            OffsetDateTime createdAt
    ) {}

    public record CreateSettlementRequest(
            @NotNull(message = "Professional ID is required")
            Long professionalId,
            @NotNull(message = "Period start date is required")
            LocalDate periodStart,
            @NotNull(message = "Period end date is required")
            LocalDate periodEnd,
            String payoutMethod
    ) {}

    public record MarkSettlementPaidRequest(
            @NotBlank(message = "Payout method is required")
            String payoutMethod,
            @NotBlank(message = "Payout reference is required")
            String payoutReference
    ) {}

    public record ProfessionalPayableSummary(
            Long professionalId,
            String professionalName,
            BigDecimal totalGrossAmount,
            BigDecimal totalCommissionEarned,
            BigDecimal totalProfessionalEarnings,
            BigDecimal totalSettledPaid,
            BigDecimal payableBalance
    ) {}

    public record SettlementResponse(
            Long settlementId,
            Long professionalId,
            String professionalName,
            String settlementReference,
            LocalDate periodStart,
            LocalDate periodEnd,
            BigDecimal grossAmount,
            BigDecimal commissionDeducted,
            BigDecimal netPayoutAmount,
            String settlementStatus,
            String payoutMethod,
            String payoutReference,
            OffsetDateTime settledAt,
            OffsetDateTime createdAt
    ) {}

    public record AdminSettlementOverviewResponse(
            BigDecimal totalPlatformCommission,
            BigDecimal totalProfessionalEarnings,
            BigDecimal totalSettledPaid,
            List<ProfessionalPayableSummary> professionals,
            List<SettlementResponse> settlements
    ) {}
}
