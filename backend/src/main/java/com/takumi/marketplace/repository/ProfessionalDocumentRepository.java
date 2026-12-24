package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.ProfessionalDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProfessionalDocumentRepository extends JpaRepository<ProfessionalDocument, Long> {
    List<ProfessionalDocument> findByProfessionalProfessionalId(Long professionalId);
}
