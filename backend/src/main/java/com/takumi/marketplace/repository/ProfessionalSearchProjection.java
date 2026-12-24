package com.takumi.marketplace.repository;

import java.math.BigDecimal;

public interface ProfessionalSearchProjection {
    Long getProfessionalId();
    String getFullName();
    Integer getExperienceYears();
    BigDecimal getAverageRating();
    Integer getJobsCompleted();
    BigDecimal getBasePrice();
    String getCategoryName();
    String getCity();
    String getArea();
    String getPostalCode();
    BigDecimal getDistanceKm();
}
