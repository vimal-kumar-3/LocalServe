package com.takumi.marketplace;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.takumi.marketplace.config.SecurityConfig;
import com.takumi.marketplace.controller.*;
import com.takumi.marketplace.dto.BookingDtos.CreateBookingRequest;
import com.takumi.marketplace.dto.ProfessionalDtos.DocumentSubmissionRequest;
import com.takumi.marketplace.dto.ProfessionalDtos.RegisterProfessionalRequest;
import com.takumi.marketplace.entity.*;
import com.takumi.marketplace.repository.*;
import com.takumi.marketplace.security.CustomUserDetailsService;
import com.takumi.marketplace.security.JwtAuthenticationFilter;
import com.takumi.marketplace.security.JwtService;
import com.takumi.marketplace.service.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {
        ProfessionalController.class,
        BookingController.class,
        AdminController.class,
        NotificationController.class
})
@TestPropertySource(properties = "app.jwt.secret=test-only-ephemeral-jwt-secret-key-32-chars-min")
@Import({
        SecurityConfig.class,
        JwtService.class,
        JwtAuthenticationFilter.class,
        CustomUserDetailsService.class,
        GlobalExceptionHandler.class,
        ProfessionalManagementService.class,
        BookingService.class,
        PaymentCommissionService.class,
        AdminService.class,
        NotificationService.class,
        DocumentStorageService.class
})
class DomainControllersSecurityTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JwtService jwtService;

    @MockitoBean private UserRepository userRepository;
    @MockitoBean private RoleRepository roleRepository;
    @MockitoBean private ServiceCategoryRepository categoryRepository;
    @MockitoBean private ProfessionalProfileRepository professionalRepository;
    @MockitoBean private ProfessionalServiceRepository professionalServiceRepository;
    @MockitoBean private ServiceLocationRepository locationRepository;
    @MockitoBean private ProfessionalDocumentRepository documentRepository;
    @MockitoBean private BookingRepository bookingRepository;
    @MockitoBean private BookingQuoteRepository quoteRepository;
    @MockitoBean private BookingStatusHistoryRepository historyRepository;
    @MockitoBean private ReviewRepository reviewRepository;
    @MockitoBean private NotificationRepository notificationRepository;
    @MockitoBean private AdminAuditLogRepository auditLogRepository;
    @MockitoBean private PaymentRepository paymentRepository;
    @MockitoBean private CommissionRuleRepository commissionRuleRepository;
    @MockitoBean private LedgerEntryRepository ledgerEntryRepository;
    @MockitoBean private PlatformPaymentSettingRepository paymentSettingRepository;
    @MockitoBean private ProfessionalSettlementRepository settlementRepository;

    private User buildUser(Long id, String email, String role) {
        User u = new User();
        u.setFullName("Test " + role);
        u.setEmail(email);
        u.setPhone("980000000" + (id % 10));
        u.setRole(role);
        u.setIsActive(true);
        u.setPasswordHash("$2a$12$dummyhashforsecuritytestonly1234567890123456789012");
        return u;
    }

    private String tokenFor(String email, String role) {
        User u = buildUser(1L, email, role);
        when(userRepository.findByEmailIgnoreCase(email)).thenReturn(Optional.of(u));
        return jwtService.generateToken(u);
    }

    @Test
    void professionalRegistrationIsPublicAndReturns201() throws Exception {
        Role proRole = new Role();
        proRole.setRoleName("PROFESSIONAL");
        ServiceCategory cat = new ServiceCategory();
        cat.setCategoryName("Carpenter");
        cat.setStartingPrice(new BigDecimal("299.00"));

        when(userRepository.existsByEmailIgnoreCase("deepak@example.com")).thenReturn(false);
        when(userRepository.findByPhone("9845011223")).thenReturn(Optional.empty());
        when(roleRepository.findByRoleName("PROFESSIONAL")).thenReturn(Optional.of(proRole));
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(cat));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(professionalRepository.save(any(ProfessionalProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        RegisterProfessionalRequest req = new RegisterProfessionalRequest(
                "Deepak Sharma",
                "deepak@example.com",
                "9845011223",
                "Secret123!",
                1L,
                5,
                new BigDecimal("299.00"),
                "Bengaluru",
                "Karnataka",
                "Jayanagar",
                "560011",
                new BigDecimal("12.9250"),
                new BigDecimal("77.5938"),
                new BigDecimal("10.00"),
                "Experienced carpenter",
                List.of(new DocumentSubmissionRequest("GOV_ID", "private://id-1", "private/pro-1/id", "id.png", "image/png", 1024L))
        );

        mockMvc.perform(post("/api/professionals/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("PROFESSIONAL"));
    }

    @Test
    void privateProfessionalDocumentsRestrictedToAdminOnly() throws Exception {
        String custToken = tokenFor("cust@takumi.test", "CUSTOMER");
        String proToken = tokenFor("pro@takumi.test", "PROFESSIONAL");
        String adminToken = tokenFor("admin@takumi.test", "ADMIN");

        ProfessionalProfile pro = new ProfessionalProfile();
        ProfessionalDocument doc = new ProfessionalDocument();
        doc.setProfessional(pro);
        doc.setDocumentType("GOV_ID");
        doc.setStorageKey("private/pro-1/id");
        doc.setDocumentUrl("private://id");
        doc.setIsPrivate(true);
        doc.setVerificationStatus("PENDING");

        when(professionalRepository.existsById(1L)).thenReturn(true);
        when(documentRepository.findByProfessionalProfessionalId(1L)).thenReturn(List.of(doc));

        mockMvc.perform(get("/api/admin/professionals/1/documents")
                        .header("Authorization", "Bearer " + custToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/professionals/1/documents")
                        .header("Authorization", "Bearer " + proToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/professionals/1/documents")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].isPrivate").value(true));
    }

    @Test
    void doubleBookingAcceptanceReturns409AndCustomerCannotAcceptBooking() throws Exception {
        String custToken = tokenFor("cust2@takumi.test", "CUSTOMER");
        String proToken = tokenFor("pro2@takumi.test", "PROFESSIONAL");

        mockMvc.perform(post("/api/bookings/10/accept")
                        .header("Authorization", "Bearer " + custToken))
                .andExpect(status().isForbidden());

        User proUser = userRepository.findByEmailIgnoreCase("pro2@takumi.test").orElseThrow();
        ProfessionalProfile pro = new ProfessionalProfile();
        pro.setUser(proUser);
        pro.setVerificationStatus("APPROVED");
        pro.setAccountStatus("ACTIVE");
        when(professionalRepository.findByUserUserId(proUser.getUserId())).thenReturn(Optional.of(pro));

        Booking alreadyAccepted = new Booking();
        alreadyAccepted.setStatus("ACCEPTED");
        alreadyAccepted.setProfessional(pro);
        when(bookingRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(alreadyAccepted));

        mockMvc.perform(post("/api/bookings/10/accept")
                        .header("Authorization", "Bearer " + proToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("CONFLICT"));
    }

    @Test
    void crossUserBookingAccessReturns403AndInvalidBookingPayloadReturns400() throws Exception {
        User owner = new User();
        owner.setEmail("owner@takumi.test");
        owner.setRole("CUSTOMER");
        // Different email & null userId comparison won't match; use distinct emails on mock
        User caller = buildUser(2L, "cust3@takumi.test", "CUSTOMER");
        when(userRepository.findByEmailIgnoreCase("cust3@takumi.test")).thenReturn(Optional.of(caller));
        String custToken = jwtService.generateToken(caller);

        // Give owner a non-null distinct userId via ReflectionTestUtils
        org.springframework.test.util.ReflectionTestUtils.setField(owner, "userId", 999L);
        org.springframework.test.util.ReflectionTestUtils.setField(caller, "userId", 2L);

        Booking otherBooking = new Booking();
        otherBooking.setCustomer(owner);
        otherBooking.setStatus("REQUESTED");
        when(bookingRepository.findById(99L)).thenReturn(Optional.of(otherBooking));

        mockMvc.perform(get("/api/bookings/99")
                        .header("Authorization", "Bearer " + custToken))
                .andExpect(status().isForbidden());

        CreateBookingRequest invalidReq = new CreateBookingRequest(
                null, "", null, "", null, null, null, null, null, LocalDate.now(), "", null
        );
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + custToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidReq)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
    }

    @Test
    void notificationsRequireAuthenticationAndBookingCreateSucceedsForCustomer() throws Exception {
        mockMvc.perform(get("/api/notifications"))
                .andExpect(status().isUnauthorized());

        User cust = buildUser(4L, "cust4@takumi.test", "CUSTOMER");
        org.springframework.test.util.ReflectionTestUtils.setField(cust, "userId", 4L);
        when(userRepository.findByEmailIgnoreCase("cust4@takumi.test")).thenReturn(Optional.of(cust));
        String custToken = jwtService.generateToken(cust);

        when(notificationRepository.findForUserOrRole(4L, "CUSTOMER")).thenReturn(List.of());
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + custToken))
                .andExpect(status().isOk());

        ServiceCategory electrician = new ServiceCategory();
        org.springframework.test.util.ReflectionTestUtils.setField(electrician, "categoryId", 1L);
        electrician.setCategoryName("Electrician");
        electrician.setStartingPrice(new BigDecimal("249.00"));
        when(userRepository.findById(4L)).thenReturn(Optional.of(cust));
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(electrician));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        CreateBookingRequest validReq = new CreateBookingRequest(
                1L, "Ceiling fan repair", "Noisy fan", "100 Feet Road", "Near Metro",
                "Indiranagar", "560038", null, null, LocalDate.now().plusDays(1), "10:00 AM - 12:00 PM", new BigDecimal("299.00")
        );

        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + custToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("REQUESTED"))
                .andExpect(jsonPath("$.ticketNumber").isNotEmpty());
    }

    @Test
    void adminApprovalImmediatelyReflectsInProfessionalMeStatus() throws Exception {
        User adminUser = buildUser(10L, "ops@takumi.local", "ADMIN");
        org.springframework.test.util.ReflectionTestUtils.setField(adminUser, "userId", 10L);
        when(userRepository.findByEmailIgnoreCase("ops@takumi.local")).thenReturn(Optional.of(adminUser));
        String adminToken = jwtService.generateToken(adminUser);

        User proUser = buildUser(11L, "worker@takumi.test", "PROFESSIONAL");
        org.springframework.test.util.ReflectionTestUtils.setField(proUser, "userId", 11L);
        when(userRepository.findByEmailIgnoreCase("worker@takumi.test")).thenReturn(Optional.of(proUser));
        String proToken = jwtService.generateToken(proUser);

        ProfessionalProfile proProfile = new ProfessionalProfile();
        org.springframework.test.util.ReflectionTestUtils.setField(proProfile, "professionalId", 77L);
        proProfile.setUser(proUser);
        proProfile.setVerificationStatus("PENDING");
        proProfile.setAccountStatus("PENDING");

        when(professionalRepository.findById(77L)).thenReturn(Optional.of(proProfile));
        when(professionalRepository.save(any(ProfessionalProfile.class))).thenAnswer(inv -> inv.getArgument(0));
        when(professionalRepository.findByUserUserId(11L)).thenReturn(Optional.of(proProfile));

        // 1. Before approval, /api/professionals/me returns PENDING
        mockMvc.perform(get("/api/professionals/me")
                        .header("Authorization", "Bearer " + proToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("PENDING"))
                .andExpect(jsonPath("$.accountStatus").value("PENDING"));

        // 2. Admin approves application
        mockMvc.perform(patch("/api/admin/professionals/77/verification")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"APPROVE\",\"note\":\"Verified ID\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("APPROVED"))
                .andExpect(jsonPath("$.accountStatus").value("ACTIVE"));

        // 3. /api/professionals/me immediately returns APPROVED
        mockMvc.perform(get("/api/professionals/me")
                        .header("Authorization", "Bearer " + proToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("APPROVED"))
                .andExpect(jsonPath("$.accountStatus").value("ACTIVE"));
    }

    @Test
    void customerOwnerSeesStartOtpWhenArrivedAndProfessionalVerifiesOtp() throws Exception {
        User customer = buildUser(20L, "vk@takumi.test", "CUSTOMER");
        org.springframework.test.util.ReflectionTestUtils.setField(customer, "userId", 20L);
        when(userRepository.findByEmailIgnoreCase("vk@takumi.test")).thenReturn(Optional.of(customer));
        String custToken = jwtService.generateToken(customer);

        User proUser = buildUser(21L, "rk@takumi.test", "PROFESSIONAL");
        org.springframework.test.util.ReflectionTestUtils.setField(proUser, "userId", 21L);
        when(userRepository.findByEmailIgnoreCase("rk@takumi.test")).thenReturn(Optional.of(proUser));
        String proToken = jwtService.generateToken(proUser);

        ProfessionalProfile pro = new ProfessionalProfile();
        org.springframework.test.util.ReflectionTestUtils.setField(pro, "professionalId", 50L);
        pro.setUser(proUser);
        pro.setVerificationStatus("APPROVED");
        pro.setAccountStatus("ACTIVE");
        when(professionalRepository.findByUserUserId(21L)).thenReturn(Optional.of(pro));

        ServiceCategory cat = new ServiceCategory();
        org.springframework.test.util.ReflectionTestUtils.setField(cat, "categoryId", 1L);
        cat.setCategoryName("Electrician");

        Booking booking = new Booking();
        org.springframework.test.util.ReflectionTestUtils.setField(booking, "bookingId", 500L);
        booking.setTicketNumber("TKM-FA72FC6D");
        booking.setCustomer(customer);
        booking.setProfessional(pro);
        booking.setCategory(cat);
        booking.setWorkType("Switchboard repair");
        booking.setServiceAddress("100 Feet Road");
        booking.setScheduledDate(LocalDate.now());
        booking.setTimeSlot("10:00 AM - 12:00 PM");
        booking.setStartOtp("4829");
        booking.setOtpVerified(false);
        booking.setStatus("ARRIVED");
        booking.setEstimatedPrice(new BigDecimal("249.00"));

        when(bookingRepository.findByCustomerUserIdOrderByCreatedAtDesc(20L)).thenReturn(List.of(booking));
        when(bookingRepository.findByProfessionalProfessionalIdOrderByScheduledDateAsc(50L)).thenReturn(List.of(booking));
        when(bookingRepository.findByIdForUpdate(500L)).thenReturn(Optional.of(booking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        // 1. Customer owner sees 4-digit startOtp when status is ARRIVED
        mockMvc.perform(get("/api/bookings/my")
                        .header("Authorization", "Bearer " + custToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].ticketNumber").value("TKM-FA72FC6D"))
                .andExpect(jsonPath("$[0].startOtp").value("4829"));

        // 2. Professional does NOT receive startOtp on assigned list
        mockMvc.perform(get("/api/bookings/assigned")
                        .header("Authorization", "Bearer " + proToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].ticketNumber").value("TKM-FA72FC6D"))
                .andExpect(jsonPath("$[0].startOtp").doesNotExist());

        // 3. Professional verifies OTP -> IN_PROGRESS and otpVerified = true
        mockMvc.perform(post("/api/bookings/500/verify-otp")
                        .header("Authorization", "Bearer " + proToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"otp\":\"4829\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.otpVerified").value(true));

        // 4. Re-verifying an already-used/expired OTP returns 409 Conflict
        mockMvc.perform(post("/api/bookings/500/verify-otp")
                        .header("Authorization", "Bearer " + proToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"otp\":\"4829\"}"))
                .andExpect(status().isConflict());
    }
}
