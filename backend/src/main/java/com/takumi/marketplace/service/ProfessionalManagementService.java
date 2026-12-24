package com.takumi.marketplace.service;

import com.takumi.marketplace.dto.AdminDtos.PrivateDocumentResponse;
import com.takumi.marketplace.dto.AuthDtos.AuthResponse;
import com.takumi.marketplace.dto.AuthDtos.UserProfileResponse;
import com.takumi.marketplace.dto.ProfessionalDtos.*;
import com.takumi.marketplace.entity.*;
import com.takumi.marketplace.repository.*;
import com.takumi.marketplace.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
public class ProfessionalManagementService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final ServiceCategoryRepository categoryRepository;
    private final ProfessionalProfileRepository professionalRepository;
    private final ProfessionalServiceRepository professionalServiceRepository;
    private final ServiceLocationRepository locationRepository;
    private final ProfessionalDocumentRepository documentRepository;
    private final NotificationRepository notificationRepository;
    private final AdminAuditLogRepository auditLogRepository;
    private final DocumentStorageService documentStorageService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public ProfessionalManagementService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            ServiceCategoryRepository categoryRepository,
            ProfessionalProfileRepository professionalRepository,
            ProfessionalServiceRepository professionalServiceRepository,
            ServiceLocationRepository locationRepository,
            ProfessionalDocumentRepository documentRepository,
            NotificationRepository notificationRepository,
            AdminAuditLogRepository auditLogRepository,
            DocumentStorageService documentStorageService,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.categoryRepository = categoryRepository;
        this.professionalRepository = professionalRepository;
        this.professionalServiceRepository = professionalServiceRepository;
        this.locationRepository = locationRepository;
        this.documentRepository = documentRepository;
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
        this.documentStorageService = documentStorageService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse registerProfessional(RegisterProfessionalRequest req) {
        String email = req.email().trim().toLowerCase();
        String phone = req.phone().trim();

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }
        if (userRepository.findByPhone(phone).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this phone number already exists.");
        }

        Role proRole = roleRepository.findByRoleName("PROFESSIONAL")
                .orElseThrow(() -> new IllegalStateException("PROFESSIONAL role not initialized in database."));
        ServiceCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new IllegalArgumentException("Service category not found: " + req.categoryId()));

        User user = new User();
        user.setRoleEntity(proRole);
        user.setRole("PROFESSIONAL");
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setPhone(phone);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setIsActive(Boolean.TRUE);
        User savedUser = userRepository.save(user);

        ProfessionalProfile profile = new ProfessionalProfile();
        profile.setUser(savedUser);
        profile.setExperienceYears(req.experienceYears());
        profile.setVerificationStatus("PENDING");
        profile.setAccountStatus("PENDING");
        profile.setBio(req.bio());
        ProfessionalProfile savedProfile = professionalRepository.save(profile);

        ProfessionalService ps = new ProfessionalService();
        ps.setProfessional(savedProfile);
        ps.setCategory(category);
        ps.setBasePrice(req.basePrice() != null ? req.basePrice() : category.getStartingPrice());
        ps.setIsAvailable(Boolean.TRUE);
        professionalServiceRepository.save(ps);

        ServiceLocation loc = new ServiceLocation();
        loc.setProfessional(savedProfile);
        loc.setCity(req.city().trim());
        loc.setState(req.state().trim());
        loc.setArea(req.area());
        loc.setPostalCode(req.postalCode());
        loc.setLatitude(req.latitude());
        loc.setLongitude(req.longitude());
        loc.setServiceRadiusKm(req.serviceRadiusKm() != null ? req.serviceRadiusKm() : new BigDecimal("10.00"));
        loc.setIsPrimary(Boolean.TRUE);
        locationRepository.save(loc);

        savePrivateDocuments(savedProfile, req.documents());

        Notification adminNote = new Notification();
        adminNote.setTargetRole("ADMIN");
        adminNote.setTitle("New professional application");
        adminNote.setMessage(savedUser.getFullName() + " applied for " + category.getCategoryName() + ".");
        adminNote.setLinkUrl("/admin/verification/" + savedProfile.getProfessionalId());
        notificationRepository.save(adminNote);

        AdminAuditLog log = new AdminAuditLog();
        log.setActorUser(savedUser);
        log.setActorLabel(savedUser.getFullName() + " (Applicant)");
        log.setActionType("APPLICATION_SUBMITTED");
        log.setEntityType("PROFESSIONAL_PROFILE");
        log.setEntityId(String.valueOf(savedProfile.getProfessionalId()));
        log.setSummary("Submitted professional registration for " + category.getCategoryName() + ".");
        auditLogRepository.save(log);

        String token = jwtService.generateToken(savedUser);
        UserProfileResponse userDto = new UserProfileResponse(
                savedUser.getUserId(), savedUser.getFullName(), savedUser.getEmail(),
                savedUser.getPhone(), savedUser.getRole(), savedUser.getIsActive(),
                savedUser.getDefaultAddress(), savedUser.getDefaultArea(), savedUser.getDefaultPostalCode()
        );
        return new AuthResponse(token, "Bearer", userDto);
    }

    @Transactional(readOnly = true)
    public ProfessionalProfileResponse getMyProfile(String email) {
        ProfessionalProfile profile = findProfileByEmail(email);
        return toResponse(profile);
    }

    @Transactional
    public ProfessionalProfileResponse updateMyProfile(String email, UpdateProfessionalProfileRequest req) {
        ProfessionalProfile profile = findProfileByEmail(email);
        User user = profile.getUser();

        if (req.fullName() != null && !req.fullName().isBlank()) user.setFullName(req.fullName().trim());
        if (req.phone() != null && !req.phone().isBlank()) user.setPhone(req.phone().trim());
        if (req.experienceYears() != null) profile.setExperienceYears(req.experienceYears());
        if (req.bio() != null) profile.setBio(req.bio());
        if (req.profilePhotoUrl() != null) profile.setProfilePhotoUrl(req.profilePhotoUrl());

        if (req.basePrice() != null || req.isAvailable() != null) {
            List<ProfessionalService> services = professionalServiceRepository.findByProfessionalProfessionalId(profile.getProfessionalId());
            for (ProfessionalService ps : services) {
                if (req.basePrice() != null) ps.setBasePrice(req.basePrice());
                if (req.isAvailable() != null) ps.setIsAvailable(req.isAvailable());
            }
        }

        if (req.city() != null || req.state() != null || req.area() != null || req.postalCode() != null
                || req.latitude() != null || req.longitude() != null || req.serviceRadiusKm() != null) {
            List<ServiceLocation> locations = locationRepository.findByProfessionalProfessionalId(profile.getProfessionalId());
            if (!locations.isEmpty()) {
                ServiceLocation loc = locations.get(0);
                if (req.city() != null) loc.setCity(req.city().trim());
                if (req.state() != null) loc.setState(req.state().trim());
                if (req.area() != null) loc.setArea(req.area());
                if (req.postalCode() != null) loc.setPostalCode(req.postalCode());
                if (req.latitude() != null) loc.setLatitude(req.latitude());
                if (req.longitude() != null) loc.setLongitude(req.longitude());
                if (req.serviceRadiusKm() != null) loc.setServiceRadiusKm(req.serviceRadiusKm());
            }
        }

        userRepository.save(user);
        ProfessionalProfile saved = professionalRepository.save(profile);
        return toResponse(saved);
    }

    @Transactional
    public ProfessionalProfileResponse resubmitApplication(String email, ResubmitApplicationRequest req) {
        ProfessionalProfile profile = findProfileByEmail(email);
        if (req.experienceYears() != null) profile.setExperienceYears(req.experienceYears());
        if (req.bio() != null) profile.setBio(req.bio());

        if (req.area() != null || req.postalCode() != null) {
            List<ServiceLocation> locations = locationRepository.findByProfessionalProfessionalId(profile.getProfessionalId());
            if (!locations.isEmpty()) {
                ServiceLocation loc = locations.get(0);
                if (req.area() != null) loc.setArea(req.area());
                if (req.postalCode() != null) loc.setPostalCode(req.postalCode());
            }
        }
        if (req.documents() != null && !req.documents().isEmpty()) {
            savePrivateDocuments(profile, req.documents());
        }

        profile.setVerificationStatus("PENDING");
        profile.setAccountStatus("PENDING");
        profile.setAdminNote(null);
        ProfessionalProfile saved = professionalRepository.save(profile);

        AdminAuditLog log = new AdminAuditLog();
        log.setActorUser(profile.getUser());
        log.setActorLabel(profile.getUser().getFullName() + " (Applicant)");
        log.setActionType("APPLICATION_RESUBMITTED");
        log.setEntityType("PROFESSIONAL_PROFILE");
        log.setEntityId(String.valueOf(saved.getProfessionalId()));
        log.setSummary("Resubmitted professional application for admin review.");
        auditLogRepository.save(log);

        return toResponse(saved);
    }

    @Transactional
    public PrivateDocumentResponse uploadMyDocument(String email, String documentType, MultipartFile file) {
        ProfessionalProfile profile = findProfileByEmail(email);
        String normalizedType = normalizeDocumentType(documentType);
        DocumentStorageService.StoredFile stored = documentStorageService.storeMultipart(profile.getProfessionalId(), file);

        ProfessionalDocument doc = new ProfessionalDocument();
        doc.setProfessional(profile);
        doc.setDocumentType(normalizedType);
        doc.setOriginalFilename(stored.originalFilename());
        doc.setStorageKey(stored.storageKey());
        doc.setDocumentUrl("private://stored/" + stored.storageKey());
        doc.setMimeType(stored.mimeType());
        doc.setFileSizeBytes(stored.fileSizeBytes());
        doc.setIsPrivate(!"WORK_PHOTO".equals(normalizedType));
        doc.setVerificationStatus("PENDING");
        ProfessionalDocument saved = documentRepository.save(doc);

        return new PrivateDocumentResponse(
                saved.getDocumentId(),
                profile.getProfessionalId(),
                saved.getDocumentType(),
                saved.getOriginalFilename(),
                "/api/professionals/me/documents/" + saved.getDocumentId() + "/content",
                saved.getMimeType(),
                saved.getFileSizeBytes(),
                saved.getIsPrivate(),
                saved.getVerificationStatus(),
                saved.getRejectionReason(),
                saved.getUploadedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<PrivateDocumentResponse> listMyDocuments(String email) {
        ProfessionalProfile profile = findProfileByEmail(email);
        return documentRepository.findByProfessionalProfessionalId(profile.getProfessionalId()).stream()
                .map(d -> new PrivateDocumentResponse(
                        d.getDocumentId(),
                        profile.getProfessionalId(),
                        d.getDocumentType(),
                        d.getOriginalFilename(),
                        "/api/professionals/me/documents/" + d.getDocumentId() + "/content",
                        d.getMimeType(),
                        d.getFileSizeBytes(),
                        d.getIsPrivate(),
                        d.getVerificationStatus(),
                        d.getRejectionReason(),
                        d.getUploadedAt()
                ))
                .toList();
    }

    private void savePrivateDocuments(ProfessionalProfile profile, List<DocumentSubmissionRequest> docs) {
        for (DocumentSubmissionRequest docReq : docs) {
            if (docReq.fileSizeBytes() != null && docReq.fileSizeBytes() > DocumentStorageService.MAX_DOCUMENT_SIZE_BYTES) {
                throw new IllegalArgumentException("Document size must not exceed 5 MB.");
            }
            String normalizedType = normalizeDocumentType(docReq.documentType());
            DocumentStorageService.StoredFile stored = documentStorageService.storeBase64OrReference(
                    profile.getProfessionalId(),
                    docReq.originalFilename(),
                    docReq.mimeType(),
                    docReq.documentUrl()
            );

            ProfessionalDocument doc = new ProfessionalDocument();
            doc.setProfessional(profile);
            doc.setDocumentType(normalizedType);
            doc.setOriginalFilename(stored.originalFilename());
            doc.setStorageKey(stored.storageKey());
            doc.setDocumentUrl("private://stored/" + stored.storageKey());
            doc.setMimeType(stored.mimeType());
            doc.setFileSizeBytes(stored.fileSizeBytes() > 0 ? stored.fileSizeBytes() : docReq.fileSizeBytes());
            doc.setIsPrivate(!"WORK_PHOTO".equals(normalizedType));
            doc.setVerificationStatus("PENDING");
            documentRepository.save(doc);
        }
    }

    private String normalizeDocumentType(String rawType) {
        String normalized = rawType == null ? "GOV_ID" : rawType.trim().toUpperCase();
        return switch (normalized) {
            case "GOV_ID", "CERTIFICATE", "WORK_PHOTO" -> normalized;
            default -> throw new IllegalArgumentException("Unsupported document type: " + rawType);
        };
    }

    private ProfessionalProfile findProfileByEmail(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        return professionalRepository.findByUserUserId(user.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Professional profile not found."));
    }

    public ProfessionalProfileResponse toResponse(ProfessionalProfile p) {
        User u = p.getUser();
        List<ProfessionalService> services = professionalServiceRepository.findByProfessionalProfessionalId(p.getProfessionalId());
        String tradeSlug = services.isEmpty() ? null : services.get(0).getCategory().getSlug();
        String categoryName = services.isEmpty() ? null : services.get(0).getCategory().getCategoryName();

        List<ServiceLocation> locations = locationRepository.findByProfessionalProfessionalId(p.getProfessionalId());
        String area = locations.isEmpty() ? null : locations.get(0).getArea();
        String postalCode = locations.isEmpty() ? null : locations.get(0).getPostalCode();

        return new ProfessionalProfileResponse(
                p.getProfessionalId(),
                u.getUserId(),
                u.getFullName(),
                u.getEmail(),
                u.getPhone(),
                tradeSlug,
                categoryName,
                area,
                postalCode,
                p.getExperienceYears(),
                p.getVerificationStatus(),
                p.getAccountStatus(),
                p.getBio(),
                p.getAdminNote(),
                p.getProfilePhotoUrl(),
                p.getAverageRating(),
                p.getTotalReviews(),
                p.getJobsCompleted(),
                p.getCreatedAt()
        );
    }
}
