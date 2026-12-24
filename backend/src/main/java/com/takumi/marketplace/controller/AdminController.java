package com.takumi.marketplace.controller;

import com.takumi.marketplace.dto.AdminDtos.*;
import com.takumi.marketplace.dto.BookingDtos.BookingResponse;
import com.takumi.marketplace.dto.PaymentDtos.*;
import com.takumi.marketplace.dto.ProfessionalDtos.ProfessionalProfileResponse;
import com.takumi.marketplace.entity.ServiceCategory;
import com.takumi.marketplace.service.AdminService;
import com.takumi.marketplace.service.PaymentCommissionService;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final PaymentCommissionService paymentService;

    public AdminController(AdminService adminService, PaymentCommissionService paymentService) {
        this.adminService = adminService;
        this.paymentService = paymentService;
    }

    @GetMapping("/professionals")
    public ResponseEntity<List<ProfessionalProfileResponse>> listProfessionals(
            @RequestParam(required = false) String verificationStatus
    ) {
        return ResponseEntity.ok(adminService.listProfessionals(verificationStatus));
    }

    @GetMapping("/professionals/{id}/documents")
    public ResponseEntity<List<PrivateDocumentResponse>> getPrivateDocuments(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getPrivateDocumentsForProfessional(id));
    }

    @GetMapping("/documents/{documentId}/content")
    public ResponseEntity<byte[]> getPrivateDocumentContent(
            @PathVariable Long documentId,
            @RequestParam(defaultValue = "false") boolean download
    ) {
        AdminService.DocumentContent content = adminService.getDocumentContentForAdmin(documentId);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(content.mimeType()));
        headers.setContentDisposition(
                (download ? ContentDisposition.attachment() : ContentDisposition.inline())
                        .filename(content.filename())
                        .build()
        );
        return new ResponseEntity<>(content.bytes(), headers, HttpStatus.OK);
    }

    @PatchMapping("/professionals/{id}/verification")
    public ResponseEntity<ProfessionalProfileResponse> verifyProfessional(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody VerifyProfessionalRequest request
    ) {
        return ResponseEntity.ok(adminService.verifyProfessional(id, authentication.getName(), request));
    }

    @GetMapping("/bookings")
    public ResponseEntity<List<BookingResponse>> listAllBookings() {
        return ResponseEntity.ok(adminService.listAllBookings());
    }

    @PostMapping("/categories")
    public ResponseEntity<ServiceCategory> createCategory(
            Authentication authentication,
            @Valid @RequestBody CreateCategoryRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminService.createCategory(authentication.getName(), request));
    }

    @PatchMapping("/categories/{id}")
    public ResponseEntity<ServiceCategory> updateCategory(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody UpdateCategoryRequest request
    ) {
        return ResponseEntity.ok(adminService.updateCategory(id, authentication.getName(), request));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<List<AuditLogResponse>> listAuditLogs() {
        return ResponseEntity.ok(adminService.listAuditLogs());
    }

    @GetMapping("/payments")
    public ResponseEntity<List<PaymentDetailResponse>> listPayments(
            @RequestParam(required = false) String paymentMethod,
            @RequestParam(required = false) String paymentStatus
    ) {
        return ResponseEntity.ok(paymentService.listAllPaymentsForAdmin(paymentMethod, paymentStatus));
    }

    @PatchMapping("/payments/{paymentId}/verify")
    public ResponseEntity<PaymentDetailResponse> verifyUpiPayment(
            @PathVariable Long paymentId,
            Authentication authentication,
            @Valid @RequestBody VerifyUpiPaymentRequest request
    ) {
        return ResponseEntity.ok(paymentService.verifyUpiPayment(paymentId, authentication.getName(), request));
    }

    @GetMapping("/payment-settings")
    public ResponseEntity<UpiSettingsResponse> getPaymentSettings() {
        return ResponseEntity.ok(paymentService.getActiveUpiConfig());
    }

    @PutMapping("/payment-settings")
    public ResponseEntity<UpiSettingsResponse> updatePaymentSettings(
            Authentication authentication,
            @Valid @RequestBody UpiSettingsRequest request
    ) {
        return ResponseEntity.ok(paymentService.updateUpiConfig(authentication.getName(), request));
    }

    @GetMapping("/settlements")
    public ResponseEntity<AdminSettlementOverviewResponse> getSettlements() {
        return ResponseEntity.ok(paymentService.getSettlementOverview());
    }

    @PostMapping("/settlements")
    public ResponseEntity<SettlementResponse> createSettlement(
            Authentication authentication,
            @Valid @RequestBody CreateSettlementRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paymentService.createSettlement(authentication.getName(), request));
    }

    @PatchMapping("/settlements/{settlementId}/mark-paid")
    public ResponseEntity<SettlementResponse> markSettlementPaid(
            @PathVariable Long settlementId,
            Authentication authentication,
            @Valid @RequestBody MarkSettlementPaidRequest request
    ) {
        return ResponseEntity.ok(paymentService.markSettlementPaid(settlementId, authentication.getName(), request));
    }
}
