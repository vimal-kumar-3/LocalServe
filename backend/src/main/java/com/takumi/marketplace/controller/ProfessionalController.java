package com.takumi.marketplace.controller;

import com.takumi.marketplace.dto.AdminDtos.PrivateDocumentResponse;
import com.takumi.marketplace.dto.AuthDtos.AuthResponse;
import com.takumi.marketplace.dto.ProfessionalDtos.*;
import com.takumi.marketplace.service.ProfessionalManagementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/professionals")
public class ProfessionalController {

    private final ProfessionalManagementService professionalService;

    public ProfessionalController(ProfessionalManagementService professionalService) {
        this.professionalService = professionalService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterProfessionalRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(professionalService.registerProfessional(request));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<ProfessionalProfileResponse> getMyProfile(Authentication authentication) {
        return ResponseEntity.ok(professionalService.getMyProfile(authentication.getName()));
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<ProfessionalProfileResponse> updateMyProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateProfessionalProfileRequest request
    ) {
        return ResponseEntity.ok(professionalService.updateMyProfile(authentication.getName(), request));
    }

    @PutMapping("/me/resubmit")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<ProfessionalProfileResponse> resubmitApplication(
            Authentication authentication,
            @Valid @RequestBody ResubmitApplicationRequest request
    ) {
        return ResponseEntity.ok(professionalService.resubmitApplication(authentication.getName(), request));
    }

    @GetMapping("/me/documents")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<List<PrivateDocumentResponse>> listMyDocuments(Authentication authentication) {
        return ResponseEntity.ok(professionalService.listMyDocuments(authentication.getName()));
    }

    @PostMapping(value = "/me/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<PrivateDocumentResponse> uploadMyDocument(
            Authentication authentication,
            @RequestParam("documentType") String documentType,
            @RequestPart("file") MultipartFile file
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(professionalService.uploadMyDocument(authentication.getName(), documentType, file));
    }
}
