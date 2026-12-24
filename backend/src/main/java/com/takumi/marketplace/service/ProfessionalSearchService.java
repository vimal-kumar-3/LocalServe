package com.takumi.marketplace.service;

import com.takumi.marketplace.repository.ProfessionalProfileRepository;
import com.takumi.marketplace.repository.ProfessionalSearchProjection;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class ProfessionalSearchService {

    private final ProfessionalProfileRepository professionalProfileRepository;

    public ProfessionalSearchService(ProfessionalProfileRepository professionalProfileRepository) {
        this.professionalProfileRepository = professionalProfileRepository;
    }

    @Transactional(readOnly = true)
    public List<ProfessionalSearchProjection> searchApprovedProfessionals(
            Long categoryId,
            Double latitude,
            Double longitude,
            Double maxDistanceKm,
            BigDecimal maxPrice,
            Integer minExperience
    ) {
        return professionalProfileRepository.searchApprovedProfessionals(
                categoryId,
                latitude,
                longitude,
                maxDistanceKm,
                maxPrice,
                minExperience
        );
    }
}
