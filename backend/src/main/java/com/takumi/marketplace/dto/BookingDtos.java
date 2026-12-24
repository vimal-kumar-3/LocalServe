package com.takumi.marketplace.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public final class BookingDtos {

    private BookingDtos() {}

    public record CreateBookingRequest(
            @NotNull(message = "Category ID is required")
            Long categoryId,

            @NotBlank(message = "Work type is required")
            @Size(max = 150)
            String workType,

            String description,

            @NotBlank(message = "Service address is required")
            String serviceAddress,

            @Size(max = 200)
            String landmark,

            @Size(max = 150)
            String area,

            @Size(max = 10)
            String postalCode,

            BigDecimal latitude,
            BigDecimal longitude,

            @NotNull(message = "Scheduled date is required")
            LocalDate scheduledDate,

            @NotBlank(message = "Time slot is required")
            @Size(max = 50)
            String timeSlot,

            @DecimalMin("0.00")
            BigDecimal estimatedPrice
    ) {}

    public record SubmitQuoteRequest(
            @NotNull(message = "Quoted amount is required")
            @DecimalMin("1.00")
            BigDecimal quotedAmount,
            String scopeNotes,
            @Min(1)
            Integer estimatedDurationMinutes
    ) {}

    public record VerifyOtpRequest(
            @NotBlank(message = "Start OTP is required")
            String otp
    ) {}

    public record UpdateBookingStatusRequest(
            @NotBlank(message = "Target status is required")
            String status,
            String note
    ) {}

    public record SubmitReviewRequest(
            @NotNull(message = "Rating is required")
            @Min(1)
            @Max(5)
            Short rating,
            String comment
    ) {}

    public record RecordPaymentRequest(
            @NotBlank(message = "Payment method is required")
            @Pattern(regexp = "ONLINE|CASH", message = "Payment method must be ONLINE or CASH")
            String paymentMethod,

            @NotNull(message = "Amount is required")
            @DecimalMin("0.01")
            BigDecimal amount,

            String idempotencyKey,
            String gatewayTransactionId
    ) {}

    public record BookingStatusHistoryResponse(
            Long historyId,
            String previousStatus,
            String newStatus,
            String note,
            OffsetDateTime createdAt
    ) {}

    public record BookingQuoteResponse(
            Long quoteId,
            Long professionalId,
            String professionalName,
            BigDecimal quotedAmount,
            String scopeNotes,
            Integer estimatedDurationMinutes,
            String status,
            OffsetDateTime createdAt
    ) {}

    public record BookingResponse(
            Long bookingId,
            String ticketNumber,
            Long customerId,
            String customerName,
            Long professionalId,
            String professionalName,
            Long categoryId,
            String categoryName,
            String workType,
            String description,
            String serviceAddress,
            String landmark,
            String area,
            String postalCode,
            LocalDate scheduledDate,
            String timeSlot,
            String startOtp,
            Boolean otpVerified,
            BigDecimal estimatedPrice,
            BigDecimal finalPrice,
            String status,
            OffsetDateTime acceptedAt,
            OffsetDateTime completedAt,
            OffsetDateTime createdAt,
            List<BookingStatusHistoryResponse> timeline,
            List<BookingQuoteResponse> quotes
    ) {}

    public record PaymentResponse(
            Long paymentId,
            Long bookingId,
            String paymentMethod,
            String paymentStatus,
            BigDecimal grossAmount,
            String currency,
            OffsetDateTime paidAt
    ) {}
}
