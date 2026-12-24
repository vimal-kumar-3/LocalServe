package com.takumi.marketplace.service;

import com.takumi.marketplace.dto.AdminDtos.*;
import com.takumi.marketplace.dto.BookingDtos.BookingResponse;
import com.takumi.marketplace.dto.ProfessionalDtos.ProfessionalProfileResponse;
import com.takumi.marketplace.entity.*;
import com.takumi.marketplace.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Service
public class AdminService {

    private final ProfessionalProfileRepository professionalRepository;
    private final ProfessionalDocumentRepository documentRepository;
    private final ServiceCategoryRepository categoryRepository;
    private final BookingRepository bookingRepository;
    private final AdminAuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final ProfessionalManagementService professionalManagementService;
    private final BookingService bookingService;
    private final DocumentStorageService documentStorageService;

    public AdminService(
            ProfessionalProfileRepository professionalRepository,
            ProfessionalDocumentRepository documentRepository,
            ServiceCategoryRepository categoryRepository,
            BookingRepository bookingRepository,
            AdminAuditLogRepository auditLogRepository,
            UserRepository userRepository,
            ProfessionalManagementService professionalManagementService,
            BookingService bookingService,
            DocumentStorageService documentStorageService
    ) {
        this.professionalRepository = professionalRepository;
        this.documentRepository = documentRepository;
        this.categoryRepository = categoryRepository;
        this.bookingRepository = bookingRepository;
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
        this.professionalManagementService = professionalManagementService;
        this.bookingService = bookingService;
        this.documentStorageService = documentStorageService;
    }

    @Transactional(readOnly = true)
    public List<ProfessionalProfileResponse> listProfessionals(String verificationStatus) {
        List<ProfessionalProfile> profiles = (verificationStatus != null && !verificationStatus.isBlank())
                ? professionalRepository.findByVerificationStatusOrderByCreatedAtDesc(verificationStatus.trim().toUpperCase())
                : professionalRepository.findAllByOrderByCreatedAtDesc();
        return profiles.stream().map(professionalManagementService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<PrivateDocumentResponse> getPrivateDocumentsForProfessional(Long professionalId) {
        if (!professionalRepository.existsById(professionalId)) {
            throw new IllegalArgumentException("Professional profile not found: " + professionalId);
        }
        return documentRepository.findByProfessionalProfessionalId(professionalId).stream()
                .map(d -> new PrivateDocumentResponse(
                        d.getDocumentId(),
                        d.getProfessional().getProfessionalId(),
                        d.getDocumentType(),
                        d.getOriginalFilename() != null ? d.getOriginalFilename() : (d.getDocumentType() + ".png"),
                        "/api/admin/documents/" + d.getDocumentId() + "/content",
                        d.getMimeType(),
                        d.getFileSizeBytes(),
                        d.getIsPrivate(),
                        d.getVerificationStatus(),
                        d.getRejectionReason(),
                        d.getUploadedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentContent getDocumentContentForAdmin(Long documentId) {
        ProfessionalDocument doc = documentRepository.findById(documentId)
                .orElseThrow(() -> new IllegalArgumentException("Document not found: " + documentId));

        byte[] bytes;
        if (doc.getDocumentUrl() != null && doc.getDocumentUrl().startsWith("data:")) {
            int commaIdx = doc.getDocumentUrl().indexOf(',');
            String base64Part = commaIdx >= 0 ? doc.getDocumentUrl().substring(commaIdx + 1) : "";
            bytes = java.util.Base64.getDecoder().decode(base64Part);
        } else {
            bytes = documentStorageService.loadBytes(doc.getStorageKey());
        }

        String filename = doc.getOriginalFilename() != null ? doc.getOriginalFilename() : ("document-" + documentId);
        String mimeType = doc.getMimeType() != null ? doc.getMimeType() : "application/octet-stream";
        return new DocumentContent(bytes, filename, mimeType);
    }

    public record DocumentContent(byte[] bytes, String filename, String mimeType) {}

    @Transactional
    public ProfessionalProfileResponse verifyProfessional(Long professionalId, String adminEmail, VerifyProfessionalRequest req) {
        User admin = userRepository.findByEmailIgnoreCase(adminEmail)
                .orElseThrow(() -> new IllegalArgumentException("Admin user not found: " + adminEmail));
        ProfessionalProfile profile = professionalRepository.findById(professionalId)
                .orElseThrow(() -> new IllegalArgumentException("Professional profile not found: " + professionalId));

        String decision = req.decision().trim().toUpperCase();
        String actionType;
        switch (decision) {
            case "APPROVE" -> {
                profile.setVerificationStatus("APPROVED");
                profile.setAccountStatus("ACTIVE");
                profile.setApprovedBy(admin);
                profile.setApprovedAt(OffsetDateTime.now());
                actionType = "APPLICATION_APPROVED";
            }
            case "CORRECTION" -> {
                profile.setVerificationStatus("NEEDS_CORRECTION");
                profile.setAccountStatus("PENDING");
                actionType = "APPLICATION_CORRECTION_REQUESTED";
            }
            case "REJECT" -> {
                profile.setVerificationStatus("REJECTED");
                profile.setAccountStatus("REJECTED");
                actionType = "APPLICATION_REJECTED";
            }
            case "BLOCK" -> {
                profile.setVerificationStatus("BLOCKED");
                profile.setAccountStatus("BLOCKED");
                actionType = "WORKER_BLOCKED";
            }
            case "UNBLOCK" -> {
                profile.setVerificationStatus("APPROVED");
                profile.setAccountStatus("ACTIVE");
                actionType = "WORKER_REACTIVATED";
            }
            default -> throw new IllegalArgumentException("Unsupported verification decision: " + decision);
        }

        profile.setAdminNote(req.note());
        ProfessionalProfile saved = professionalRepository.save(profile);

        AdminAuditLog log = new AdminAuditLog();
        log.setActorUser(admin);
        log.setActorLabel(admin.getFullName() + " (ADMIN)");
        log.setActionType(actionType);
        log.setEntityType("PROFESSIONAL_PROFILE");
        log.setEntityId(String.valueOf(saved.getProfessionalId()));
        log.setSummary(req.note() != null && !req.note().isBlank()
                ? req.note()
                : "Updated verification status to " + saved.getVerificationStatus());
        auditLogRepository.save(log);

        return professionalManagementService.toResponse(saved);
    }

    @Transactional
    public ServiceCategory createCategory(String adminEmail, CreateCategoryRequest req) {
        User admin = userRepository.findByEmailIgnoreCase(adminEmail)
                .orElseThrow(() -> new IllegalArgumentException("Admin user not found: " + adminEmail));

        String slug = (req.slug() != null && !req.slug().isBlank())
                ? req.slug().trim().toLowerCase()
                : req.categoryName().trim().toLowerCase().replaceAll("[^a-z0-9]+", "-");

        ServiceCategory cat = new ServiceCategory();
        cat.setCategoryName(req.categoryName().trim());
        cat.setSlug(slug);
        cat.setIcon(req.icon());
        cat.setStartingPrice(req.startingPrice());
        cat.setDescription(req.description());
        cat.setIsActive(Boolean.TRUE);
        ServiceCategory saved = categoryRepository.save(cat);

        AdminAuditLog log = new AdminAuditLog();
        log.setActorUser(admin);
        log.setActorLabel(admin.getFullName() + " (ADMIN)");
        log.setActionType("CATEGORY_CREATED");
        log.setEntityType("SERVICE_CATEGORY");
        log.setEntityId(String.valueOf(saved.getCategoryId()));
        log.setSummary("Created service category " + saved.getCategoryName());
        auditLogRepository.save(log);

        return saved;
    }

    @Transactional
    public ServiceCategory updateCategory(Long categoryId, String adminEmail, UpdateCategoryRequest req) {
        User admin = userRepository.findByEmailIgnoreCase(adminEmail)
                .orElseThrow(() -> new IllegalArgumentException("Admin user not found: " + adminEmail));
        ServiceCategory cat = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + categoryId));

        if (req.categoryName() != null && !req.categoryName().isBlank()) cat.setCategoryName(req.categoryName().trim());
        if (req.startingPrice() != null) cat.setStartingPrice(req.startingPrice());
        if (req.description() != null) cat.setDescription(req.description());
        if (req.isActive() != null) cat.setIsActive(req.isActive());
        ServiceCategory saved = categoryRepository.save(cat);

        AdminAuditLog log = new AdminAuditLog();
        log.setActorUser(admin);
        log.setActorLabel(admin.getFullName() + " (ADMIN)");
        log.setActionType("CATEGORY_UPDATED");
        log.setEntityType("SERVICE_CATEGORY");
        log.setEntityId(String.valueOf(saved.getCategoryId()));
        log.setSummary("Updated service category " + saved.getCategoryName());
        auditLogRepository.save(log);

        return saved;
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listAllBookings() {
        return bookingRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(bookingService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> listAuditLogs() {
        return auditLogRepository.findTop50ByOrderByCreatedAtDesc().stream()
                .map(l -> new AuditLogResponse(
                        l.getAuditLogId(),
                        l.getActorLabel(),
                        l.getActionType(),
                        l.getEntityType(),
                        l.getEntityId(),
                        l.getSummary(),
                        l.getCreatedAt()
                ))
                .toList();
    }
}
