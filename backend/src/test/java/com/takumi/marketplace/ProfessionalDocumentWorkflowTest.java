package com.takumi.marketplace;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.takumi.marketplace.config.SecurityConfig;
import com.takumi.marketplace.controller.AdminController;
import com.takumi.marketplace.controller.GlobalExceptionHandler;
import com.takumi.marketplace.controller.ProfessionalController;
import com.takumi.marketplace.dto.ProfessionalDtos.DocumentSubmissionRequest;
import com.takumi.marketplace.dto.ProfessionalDtos.RegisterProfessionalRequest;
import com.takumi.marketplace.entity.*;
import com.takumi.marketplace.repository.*;
import com.takumi.marketplace.security.CustomUserDetailsService;
import com.takumi.marketplace.security.JwtAuthenticationFilter;
import com.takumi.marketplace.security.JwtService;
import com.takumi.marketplace.service.*;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {ProfessionalController.class, AdminController.class})
@TestPropertySource(properties = {
        "app.jwt.secret=test-only-ephemeral-jwt-secret-key-32-chars-min",
        "app.upload.dir=D:/TAKUMI_Uploads_Test"
})
@Import({
        SecurityConfig.class,
        JwtService.class,
        JwtAuthenticationFilter.class,
        CustomUserDetailsService.class,
        GlobalExceptionHandler.class,
        ProfessionalManagementService.class,
        AdminService.class,
        DocumentStorageService.class,
        BookingService.class,
        PaymentCommissionService.class
})
class ProfessionalDocumentWorkflowTest {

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

    @AfterAll
    static void cleanupTestUploadDir() throws IOException {
        Path testRoot = Paths.get("D:/TAKUMI_Uploads_Test");
        if (Files.exists(testRoot)) {
            try (var stream = Files.walk(testRoot)) {
                stream.sorted(Comparator.reverseOrder()).forEach(p -> {
                    try { Files.deleteIfExists(p); } catch (IOException ignored) {}
                });
            }
        }
    }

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

    @Test
    void registerWithDocumentsPersistsToDDriveAndAdminCanRetrieveAndStreamThem() throws Exception {
        Role proRole = new Role();
        proRole.setRoleName("PROFESSIONAL");
        ServiceCategory cat = new ServiceCategory();
        ReflectionTestUtils.setField(cat, "categoryId", 1L);
        cat.setCategoryName("Electrician");
        cat.setSlug("electrician");
        cat.setStartingPrice(new BigDecimal("249.00"));

        when(userRepository.existsByEmailIgnoreCase("rk@takumi.test")).thenReturn(false);
        when(userRepository.findByPhone("9845000011")).thenReturn(Optional.empty());
        when(roleRepository.findByRoleName("PROFESSIONAL")).thenReturn(Optional.of(proRole));
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(cat));

        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            if (u.getUserId() == null) ReflectionTestUtils.setField(u, "userId", 88L);
            return u;
        });
        when(professionalRepository.save(any(ProfessionalProfile.class))).thenAnswer(inv -> {
            ProfessionalProfile p = inv.getArgument(0);
            if (p.getProfessionalId() == null) ReflectionTestUtils.setField(p, "professionalId", 77L);
            return p;
        });

        List<ProfessionalDocument> storedDocs = new ArrayList<>();
        when(documentRepository.save(any(ProfessionalDocument.class))).thenAnswer(inv -> {
            ProfessionalDocument d = inv.getArgument(0);
            if (d.getDocumentId() == null) {
                ReflectionTestUtils.setField(d, "documentId", (long) (storedDocs.size() + 1));
            }
            storedDocs.add(d);
            return d;
        });

        String pngDataUrl = "data:image/png;base64," + Base64.getEncoder().encodeToString("FAKE_PNG_BYTES".getBytes(StandardCharsets.UTF_8));
        String pdfDataUrl = "data:application/pdf;base64," + Base64.getEncoder().encodeToString("%PDF-1.4 TEST".getBytes(StandardCharsets.UTF_8));

        RegisterProfessionalRequest req = new RegisterProfessionalRequest(
                "RK Electrician",
                "rk@takumi.test",
                "9845000011",
                "StrongPass123",
                1L,
                8,
                new BigDecimal("299.00"),
                "Bengaluru",
                "Karnataka",
                "Indiranagar",
                "560038",
                null,
                null,
                new BigDecimal("10.00"),
                "Licensed electrician",
                List.of(
                        new DocumentSubmissionRequest("GOV_ID", pngDataUrl, null, "gov-id.png", "image/png", 14L),
                        new DocumentSubmissionRequest("CERTIFICATE", pdfDataUrl, null, "wireman-cert.pdf", "application/pdf", 13L),
                        new DocumentSubmissionRequest("WORK_PHOTO", pngDataUrl, null, "panel-work.png", "image/png", 14L)
                )
        );

        mockMvc.perform(post("/api/professionals/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("PROFESSIONAL"));

        assertThat(storedDocs).hasSize(3);
        for (ProfessionalDocument d : storedDocs) {
            Path diskFile = Paths.get("D:/TAKUMI_Uploads_Test").resolve(d.getStorageKey());
            assertThat(Files.exists(diskFile)).isTrue();
        }

        when(professionalRepository.existsById(77L)).thenReturn(true);
        when(documentRepository.findByProfessionalProfessionalId(77L)).thenReturn(storedDocs);
        when(documentRepository.findById(1L)).thenReturn(Optional.of(storedDocs.get(0)));
        when(documentRepository.findById(2L)).thenReturn(Optional.of(storedDocs.get(1)));

        User admin = makeUser(1L, "ops@takumi.local", "ADMIN", "Admin");
        User customer = makeUser(2L, "cust@takumi.test", "CUSTOMER", "Customer");
        User otherPro = makeUser(3L, "otherpro@takumi.test", "PROFESSIONAL", "Other Pro");

        String adminToken = jwtService.generateToken(admin);
        String custToken = jwtService.generateToken(customer);
        String otherProToken = jwtService.generateToken(otherPro);

        // Unauthorized users cannot access Admin document listing or content
        mockMvc.perform(get("/api/admin/professionals/77/documents")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/professionals/77/documents").header("Authorization", "Bearer " + custToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/professionals/77/documents").header("Authorization", "Bearer " + otherProToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/documents/1/content").header("Authorization", "Bearer " + otherProToken))
                .andExpect(status().isForbidden());

        // Admin retrieves all 3 uploaded documents without filesystem path exposure
        mockMvc.perform(get("/api/admin/professionals/77/documents")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].documentType").value("GOV_ID"))
                .andExpect(jsonPath("$[0].originalFilename").value("gov-id.png"))
                .andExpect(jsonPath("$[0].contentUrl").value("/api/admin/documents/1/content"))
                .andExpect(jsonPath("$[1].documentType").value("CERTIFICATE"))
                .andExpect(jsonPath("$[1].originalFilename").value("wireman-cert.pdf"))
                .andExpect(jsonPath("$[2].documentType").value("WORK_PHOTO"));

        // Admin streams PDF certificate bytes
        mockMvc.perform(get("/api/admin/documents/2/content?download=true")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString("wireman-cert.pdf")))
                .andExpect(content().bytes("%PDF-1.4 TEST".getBytes(StandardCharsets.UTF_8)));
    }

    @Test
    void multipartUploadValidatesMimeTypeAndPersistsForOwner() throws Exception {
        User proUser = makeUser(50L, "pro50@takumi.test", "PROFESSIONAL", "Pro Fifty");
        ProfessionalProfile pro = new ProfessionalProfile();
        ReflectionTestUtils.setField(pro, "professionalId", 500L);
        pro.setUser(proUser);
        when(professionalRepository.findByUserUserId(50L)).thenReturn(Optional.of(pro));
        when(documentRepository.save(any(ProfessionalDocument.class))).thenAnswer(inv -> {
            ProfessionalDocument d = inv.getArgument(0);
            ReflectionTestUtils.setField(d, "documentId", 901L);
            return d;
        });

        String proToken = jwtService.generateToken(proUser);

        MockMultipartFile validFile = new MockMultipartFile(
                "file", "my-cert.pdf", "application/pdf", "%PDF-1.4 VALID".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/professionals/me/documents")
                        .file(validFile)
                        .param("documentType", "CERTIFICATE")
                        .header("Authorization", "Bearer " + proToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.documentType").value("CERTIFICATE"))
                .andExpect(jsonPath("$.originalFilename").value("my-cert.pdf"));

        MockMultipartFile invalidExe = new MockMultipartFile(
                "file", "bad.exe", "application/x-msdownload", "MZ".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/professionals/me/documents")
                        .file(invalidExe)
                        .param("documentType", "GOV_ID")
                        .header("Authorization", "Bearer " + proToken))
                .andExpect(status().isBadRequest());
    }
}
