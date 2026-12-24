package com.takumi.marketplace.controller;

import com.takumi.marketplace.entity.ServiceCategory;
import com.takumi.marketplace.repository.ProfessionalSearchProjection;
import com.takumi.marketplace.repository.ServiceCategoryRepository;
import com.takumi.marketplace.service.ProfessionalSearchService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class TakumiApiController {

    private final ServiceCategoryRepository categoryRepository;
    private final ProfessionalSearchService searchService;

    public TakumiApiController(
            ServiceCategoryRepository categoryRepository,
            ProfessionalSearchService searchService
    ) {
        this.categoryRepository = categoryRepository;
        this.searchService = searchService;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "takumi-backend",
                "database", "PostgreSQL"
        ));
    }

    @GetMapping("/categories")
    public ResponseEntity<List<ServiceCategory>> listActiveCategories() {
        return ResponseEntity.ok(categoryRepository.findByIsActiveTrueOrderByCategoryIdAsc());
    }

    @GetMapping("/professionals/search")
    public ResponseEntity<List<ProfessionalSearchProjection>> searchProfessionals(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lon,
            @RequestParam(required = false) Double maxDistanceKm,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Integer minExperience
    ) {
        return ResponseEntity.ok(
                searchService.searchApprovedProfessionals(categoryId, lat, lon, maxDistanceKm, maxPrice, minExperience)
        );
    }
}
