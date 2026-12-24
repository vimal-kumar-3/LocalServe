package com.takumi.marketplace;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.takumi.marketplace.config.SecurityConfig;
import com.takumi.marketplace.controller.AdminController;
import com.takumi.marketplace.controller.GlobalExceptionHandler;
import com.takumi.marketplace.controller.PaymentController;
import com.takumi.marketplace.dto.PaymentDtos.*;
import com.takumi.marketplace.entity.*;
import com.takumi.marketplace.repository.*;
import com.takumi.marketplace.security.CustomUserDetailsService;
import com.takumi.marketplace.security.JwtAuthenticationFilter;
import com.takumi.marketplace.security.JwtService;
import com.takumi.marketplace.service.AdminService;
import com.takumi.marketplace.service.BookingService;
import com.takumi.marketplace.service.DocumentStorageService;
import com.takumi.marketplace.service.PaymentCommissionService;
import com.takumi.marketplace.service.ProfessionalManagementService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {PaymentController.class, AdminController.class})
@TestPropertySource(properties = "app.jwt.secret=test-only-ephemeral-jwt-secret-key-32-chars-min")
@Import({
        SecurityConfig.class,
        JwtService.class,
        JwtAuthenticationFilter.class,
        CustomUserDetailsService.class,
        GlobalExceptionHandler.class,
        PaymentCommissionService.class,
        AdminService.class,
        ProfessionalManagementService.class,
        BookingService.class,
        DocumentStorageService.class
})
class PaymentAndCommissionTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JwtService jwtService;
    @Autowired private PaymentCommissionService paymentService;

    @MockitoBean private UserRepository userRepository;
    @MockitoBean private RoleRepository roleRepository;
    @MockitoBean private ServiceCategoryRepository categoryRepository;
    @MockitoBean private PaymentRepository paymentRepository;
    @MockitoBean private BookingRepository bookingRepository;
    @MockitoBean private BookingQuoteRepository quoteRepository;
    @MockitoBean private BookingStatusHistoryRepository historyRepository;
    @MockitoBean private CommissionRuleRepository commissionRuleRepository;
    @MockitoBean private LedgerEntryRepository ledgerEntryRepository;
    @MockitoBean private PlatformPaymentSettingRepository paymentSettingRepository;
    @MockitoBean private ProfessionalSettlementRepository settlementRepository;
    @MockitoBean private ProfessionalProfileRepository professionalRepository;
    @MockitoBean private ProfessionalServiceRepository professionalServiceRepository;
    @MockitoBean private ServiceLocationRepository locationRepository;
    @MockitoBean private ProfessionalDocumentRepository documentRepository;
    @MockitoBean private ReviewRepository reviewRepository;
    @MockitoBean private AdminAuditLogRepository auditLogRepository;
    @MockitoBean private NotificationRepository notificationRepository;

    private User makeUser(Long id, String email, String role, String name) {
        User u = new User();
        ReflectionTestUtils.setField(u, "userId", id);
        u.setFullName(name);
        u.setEmail(email);
        u.setPhone("98000000" + id);
        u.setRole(role);
        u.setIsActive(true);
        u.setPasswordHash("$2a$12$dummyhashforsecuritytestonly1234567890123456789012");
        when(userRepository.findByEmailIgnoreCase(email)).thenReturn(Optional.of(u));
        return u;
    }

    private Booking makeBooking(Long bookingId, User customer, ProfessionalProfile pro) {
        ServiceCategory cat = new ServiceCategory();
        ReflectionTestUtils.setField(cat, "categoryId", 1L);
        cat.setCategoryName("Electrician");

        Booking b = new Booking();
        ReflectionTestUtils.setField(b, "bookingId", bookingId);
        b.setTicketNumber("TKM-PAY-" + bookingId);
        b.setCustomer(customer);
        b.setProfessional(pro);
        b.setCategory(cat);
        b.setWorkType("Wiring check");
        b.setServiceAddress("Indiranagar");
        b.setScheduledDate(LocalDate.now());
        b.setTimeSlot("10:00 AM - 12:00 PM");
        b.setStatus("COMPLETED");
        return b;
    }

    @Test
    void cashPaymentFlowAndCommission15PercentAndIdempotency() throws Exception {
        User cust = makeUser(1L, "cust@takumi.test", "CUSTOMER", "Ananya");
        User proUser = makeUser(2L, "pro@takumi.test", "PROFESSIONAL", "Raghav");
        ProfessionalProfile pro = new ProfessionalProfile();
        ReflectionTestUtils.setField(pro, "professionalId", 10L);
        pro.setUser(proUser);

        Booking booking = makeBooking(100L, cust, pro);
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(booking));
        when(paymentRepository.findByBookingBookingIdOrderByCreatedAtDesc(100L)).thenReturn(List.of());
        when(professionalRepository.findByUserUserId(2L)).thenReturn(Optional.of(pro));

        List<Payment> savedPayments = new ArrayList<>();
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            if (p.getPaymentId() == null) ReflectionTestUtils.setField(p, "paymentId", 501L);
            savedPayments.add(p);
            return p;
        });

        String custToken = jwtService.generateToken(cust);
        String proToken = jwtService.generateToken(proUser);

        // Customer selects Cash Payment for ₹1,000
        mockMvc.perform(post("/api/bookings/100/payments/cash")
                        .header("Authorization", "Bearer " + custToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CashPaymentRequest(new BigDecimal("1000.00")))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentMethod").value("CASH"))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING"));

        // Customer CANNOT mark cash as collected (403)
        mockMvc.perform(post("/api/payments/501/cash-collected")
                        .header("Authorization", "Bearer " + custToken))
                .andExpect(status().isForbidden());

        Payment cashPayment = savedPayments.get(0);
        when(paymentRepository.findById(501L)).thenReturn(Optional.of(cashPayment));
        when(ledgerEntryRepository.existsByPaymentPaymentIdAndEntryType(501L, "PLATFORM_COMMISSION"))
                .thenReturn(false)
                .thenReturn(true);

        // Assigned professional marks cash collected -> 15% (150.00) & 85% (850.00)
        mockMvc.perform(post("/api/payments/501/cash-collected")
                        .header("Authorization", "Bearer " + proToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("CASH_COLLECTED"))
                .andExpect(jsonPath("$.commissionAmount").value(150.00))
                .andExpect(jsonPath("$.professionalAmount").value(850.00));

        // Retry cash-collected does NOT create duplicate ledger entries
        mockMvc.perform(post("/api/payments/501/cash-collected")
                        .header("Authorization", "Bearer " + proToken))
                .andExpect(status().isOk());

        verify(ledgerEntryRepository, times(3)).save(any(LedgerEntry.class));
    }

    @Test
    void upiPaymentSubmissionAdminApprovalRejectionAndDuplicateUtrPrevention() throws Exception {
        User cust = makeUser(3L, "cust2@takumi.test", "CUSTOMER", "Vikram");
        User otherCust = makeUser(4L, "other@takumi.test", "CUSTOMER", "Other");
        User proUser = makeUser(5L, "pro2@takumi.test", "PROFESSIONAL", "Sunil");
        User admin = makeUser(6L, "ops@takumi.local", "ADMIN", "Ops Admin");

        ProfessionalProfile pro = new ProfessionalProfile();
        ReflectionTestUtils.setField(pro, "professionalId", 20L);
        pro.setUser(proUser);

        Booking booking = makeBooking(200L, cust, pro);
        when(bookingRepository.findById(200L)).thenReturn(Optional.of(booking));
        when(paymentRepository.findByBookingBookingIdOrderByCreatedAtDesc(200L)).thenReturn(List.of());

        List<Payment> savedUpi = new ArrayList<>();
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            if (p.getPaymentId() == null) ReflectionTestUtils.setField(p, "paymentId", 601L);
            savedUpi.add(p);
            return p;
        });

        String custToken = jwtService.generateToken(cust);
        String otherCustToken = jwtService.generateToken(otherCust);
        String adminToken = jwtService.generateToken(admin);

        // Unrelated customer cannot submit payment for another's booking (403)
        mockMvc.perform(post("/api/bookings/200/payments/upi")
                        .header("Authorization", "Bearer " + otherCustToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpiPaymentRequest(new BigDecimal("1000.00"), "UTR123456789", null))))
                .andExpect(status().isForbidden());

        // Invalid UTR format returns 400
        mockMvc.perform(post("/api/bookings/200/payments/upi")
                        .header("Authorization", "Bearer " + custToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"amount\":1000,\"utrNumber\":\"!!\"}"))
                .andExpect(status().isBadRequest());

        // Valid UPI submission sets PENDING_VERIFICATION (NOT PAID)
        when(paymentRepository.existsByUtrNumberIgnoreCase("UTR9988776655")).thenReturn(false);
        mockMvc.perform(post("/api/bookings/200/payments/upi")
                        .header("Authorization", "Bearer " + custToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpiPaymentRequest(new BigDecimal("1000.00"), "UTR9988776655", "data:image/png;base64,abc"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentStatus").value("PENDING_VERIFICATION"))
                .andExpect(jsonPath("$.commissionAmount").doesNotExist());

        // Duplicate UTR returns 409 Conflict
        when(paymentRepository.existsByUtrNumberIgnoreCase("UTR9988776655")).thenReturn(true);
        mockMvc.perform(post("/api/bookings/200/payments/upi")
                        .header("Authorization", "Bearer " + custToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpiPaymentRequest(new BigDecimal("1000.00"), "UTR9988776655", null))))
                .andExpect(status().isConflict());

        // Customer CANNOT verify their own payment (403)
        mockMvc.perform(patch("/api/admin/payments/601/verify")
                        .header("Authorization", "Bearer " + custToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"APPROVE\"}"))
                .andExpect(status().isForbidden());

        // Admin approves UPI payment -> PAID + 15% commission once
        Payment upiPayment = savedUpi.get(0);
        when(paymentRepository.findById(601L)).thenReturn(Optional.of(upiPayment));
        when(ledgerEntryRepository.existsByPaymentPaymentIdAndEntryType(601L, "PLATFORM_COMMISSION"))
                .thenReturn(false)
                .thenReturn(true);

        mockMvc.perform(patch("/api/admin/payments/601/verify")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"APPROVE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.commissionAmount").value(150.00))
                .andExpect(jsonPath("$.professionalAmount").value(850.00));

        // Retrying APPROVE does not duplicate commission
        mockMvc.perform(patch("/api/admin/payments/601/verify")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"APPROVE\"}"))
                .andExpect(status().isOk());
        verify(ledgerEntryRepository, times(3)).save(any(LedgerEntry.class));

        // Rejection flow with reason
        Payment secondUpi = new Payment();
        ReflectionTestUtils.setField(secondUpi, "paymentId", 602L);
        secondUpi.setBooking(booking);
        secondUpi.setCustomer(cust);
        secondUpi.setPaymentMethod("ONLINE");
        secondUpi.setPaymentStatus("PENDING_VERIFICATION");
        secondUpi.setGrossAmount(new BigDecimal("500.00"));
        secondUpi.setUtrNumber("UTR000111222");
        when(paymentRepository.findById(602L)).thenReturn(Optional.of(secondUpi));

        mockMvc.perform(patch("/api/admin/payments/602/verify")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"REJECT\",\"rejectionReason\":\"UTR mismatch\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("REJECTED"))
                .andExpect(jsonPath("$.rejectionReason").value("UTR mismatch"));
    }

    @Test
    void settlementTrackingComputesPayablesAndMarksPaidOnlyByAdmin() throws Exception {
        User cust = makeUser(7L, "cust3@takumi.test", "CUSTOMER", "Meera");
        User proUser = makeUser(8L, "pro3@takumi.test", "PROFESSIONAL", "Harish");
        User admin = makeUser(9L, "ops2@takumi.local", "ADMIN", "Admin");

        ProfessionalProfile pro = new ProfessionalProfile();
        ReflectionTestUtils.setField(pro, "professionalId", 30L);
        pro.setUser(proUser);

        Booking booking = makeBooking(300L, cust, pro);
        Payment paid = new Payment();
        ReflectionTestUtils.setField(paid, "paymentId", 701L);
        paid.setBooking(booking);
        paid.setCustomer(cust);
        paid.setPaymentMethod("ONLINE");
        paid.setPaymentStatus("PAID");
        paid.setGrossAmount(new BigDecimal("1000.00"));

        when(paymentRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(paid));
        when(settlementRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());
        when(professionalRepository.findById(30L)).thenReturn(Optional.of(pro));
        when(settlementRepository.findByProfessionalProfessionalIdOrderByPeriodEndDesc(30L)).thenReturn(List.of());

        List<ProfessionalSettlement> savedSettlements = new ArrayList<>();
        when(settlementRepository.save(any(ProfessionalSettlement.class))).thenAnswer(inv -> {
            ProfessionalSettlement s = inv.getArgument(0);
            if (s.getSettlementId() == null) ReflectionTestUtils.setField(s, "settlementId", 801L);
            savedSettlements.add(s);
            return s;
        });

        String adminToken = jwtService.generateToken(admin);

        mockMvc.perform(get("/api/admin/settlements")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalPlatformCommission").value(150.00))
                .andExpect(jsonPath("$.totalProfessionalEarnings").value(850.00))
                .andExpect(jsonPath("$.professionals[0].payableBalance").value(850.00));

        CreateSettlementRequest createReq = new CreateSettlementRequest(30L, LocalDate.now(), LocalDate.now(), "BANK_TRANSFER");
        mockMvc.perform(post("/api/admin/settlements")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.settlementStatus").value("PENDING"))
                .andExpect(jsonPath("$.netPayoutAmount").value(850.00));

        ProfessionalSettlement pendingSettlement = savedSettlements.get(0);
        when(settlementRepository.findById(801L)).thenReturn(Optional.of(pendingSettlement));

        mockMvc.perform(patch("/api/admin/settlements/801/mark-paid")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"payoutMethod\":\"NEFT\",\"payoutReference\":\"NEFT-12345\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.settlementStatus").value("PAID"))
                .andExpect(jsonPath("$.payoutReference").value("NEFT-12345"));

        assertThat(pendingSettlement.getSettlementStatus()).isEqualTo("PAID");
    }
}
