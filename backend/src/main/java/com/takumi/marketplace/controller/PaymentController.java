package com.takumi.marketplace.controller;

import com.takumi.marketplace.dto.PaymentDtos.*;
import com.takumi.marketplace.service.PaymentCommissionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PaymentController {

    private final PaymentCommissionService paymentService;

    public PaymentController(PaymentCommissionService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/payments/upi-config")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<UpiSettingsResponse> getUpiConfig() {
        return ResponseEntity.ok(paymentService.getActiveUpiConfig());
    }

    @GetMapping("/bookings/{id}/payments")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<PaymentDetailResponse>> getBookingPayments(
            @PathVariable Long id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(paymentService.getPaymentsForBooking(id, authentication.getName()));
    }

    @PostMapping("/bookings/{id}/payments/cash")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<PaymentDetailResponse> submitCashPayment(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody CashPaymentRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paymentService.submitCashPayment(id, authentication.getName(), request));
    }

    @PostMapping("/bookings/{id}/payments/upi")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<PaymentDetailResponse> submitUpiPayment(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody UpiPaymentRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paymentService.submitUpiPayment(id, authentication.getName(), request));
    }

    @PostMapping("/payments/{paymentId}/cash-collected")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<PaymentDetailResponse> markCashCollected(
            @PathVariable Long paymentId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(paymentService.markCashCollected(paymentId, authentication.getName()));
    }
}
