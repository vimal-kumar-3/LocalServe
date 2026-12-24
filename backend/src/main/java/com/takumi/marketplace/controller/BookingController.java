package com.takumi.marketplace.controller;

import com.takumi.marketplace.dto.BookingDtos.*;
import com.takumi.marketplace.entity.Payment;
import com.takumi.marketplace.service.BookingService;
import com.takumi.marketplace.service.PaymentCommissionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;
    private final PaymentCommissionService paymentService;

    public BookingController(BookingService bookingService, PaymentCommissionService paymentService) {
        this.bookingService = bookingService;
        this.paymentService = paymentService;
    }

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<BookingResponse> createBooking(
            Authentication authentication,
            @Valid @RequestBody CreateBookingRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.createCustomerBooking(authentication.getName(), request));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<BookingResponse>> getMyBookings(Authentication authentication) {
        return ResponseEntity.ok(bookingService.getCustomerBookings(authentication.getName()));
    }

    @GetMapping("/available")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<List<BookingResponse>> getAvailableBookings(Authentication authentication) {
        return ResponseEntity.ok(bookingService.getAvailableBookingsForProfessional(authentication.getName()));
    }

    @GetMapping("/assigned")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<List<BookingResponse>> getAssignedBookings(Authentication authentication) {
        return ResponseEntity.ok(bookingService.getAssignedBookingsForProfessional(authentication.getName()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<BookingResponse> getBooking(
            @PathVariable Long id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(bookingService.getBookingForActor(id, authentication.getName()));
    }

    @PostMapping("/{id}/accept")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<BookingResponse> acceptBooking(
            @PathVariable Long id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(bookingService.acceptBooking(id, authentication.getName()));
    }

    @PostMapping("/{id}/quote")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<BookingQuoteResponse> submitQuote(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody SubmitQuoteRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.submitQuoteForBooking(id, authentication.getName(), request));
    }

    @PostMapping("/quotes/{quoteId}/accept")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<BookingResponse> acceptQuote(
            @PathVariable Long quoteId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(bookingService.acceptQuoteAsCustomer(quoteId, authentication.getName()));
    }

    @PostMapping("/{id}/verify-otp")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<BookingResponse> verifyOtp(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody VerifyOtpRequest request
    ) {
        return ResponseEntity.ok(bookingService.verifyOtpAndStartWork(id, authentication.getName(), request.otp()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<BookingResponse> updateStatus(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody UpdateBookingStatusRequest request
    ) {
        return ResponseEntity.ok(
                bookingService.advanceBookingStatus(id, authentication.getName(), request.status(), request.note())
        );
    }

    @PostMapping("/{id}/review")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<Map<String, String>> submitReview(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody SubmitReviewRequest request
    ) {
        bookingService.submitReview(id, authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Review submitted."));
    }

    @PostMapping("/{id}/pay")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'PROFESSIONAL')")
    public ResponseEntity<PaymentResponse> recordPayment(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody RecordPaymentRequest request
    ) {
        // Verify caller is authorized on this booking before recording payment
        bookingService.getBookingForActor(id, authentication.getName());
        Payment p = paymentService.recordPaymentAndCommission(
                id,
                request.paymentMethod(),
                request.amount(),
                request.idempotencyKey(),
                request.gatewayTransactionId()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(new PaymentResponse(
                p.getPaymentId(),
                id,
                p.getPaymentMethod(),
                p.getPaymentStatus(),
                p.getGrossAmount(),
                p.getCurrency(),
                p.getPaidAt()
        ));
    }
}
