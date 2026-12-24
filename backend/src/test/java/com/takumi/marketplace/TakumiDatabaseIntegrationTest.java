package com.takumi.marketplace;

import com.takumi.marketplace.entity.*;
import com.takumi.marketplace.repository.*;
import com.takumi.marketplace.service.BookingService;
import com.takumi.marketplace.service.PaymentCommissionService;
import com.takumi.marketplace.service.ProfessionalSearchService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class TakumiDatabaseIntegrationTest {

    @Autowired private ServiceCategoryRepository categoryRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private ProfessionalProfileRepository professionalRepository;
    @Autowired private ProfessionalServiceRepository professionalServiceRepository;
    @Autowired private ServiceLocationRepository locationRepository;
    @Autowired private BookingService bookingService;
    @Autowired private PaymentCommissionService paymentCommissionService;
    @Autowired private ProfessionalSearchService searchService;
    @Autowired private LedgerEntryRepository ledgerEntryRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void initialCategoriesAndRolesAreSeeded() {
        List<ServiceCategory> categories = categoryRepository.findByIsActiveTrueOrderByCategoryIdAsc();
        assertThat(categories)
                .extracting(ServiceCategory::getCategoryName)
                .contains("Electrician", "Plumber", "Carpenter", "Painter", "AC Repair");

        assertThat(roleRepository.findByRoleName("ADMIN")).isPresent();
        assertThat(roleRepository.findByRoleName("CUSTOMER")).isPresent();
        assertThat(roleRepository.findByRoleName("PROFESSIONAL")).isPresent();
    }

    @Test
    void endToEndBookingPaymentCommissionAndDistanceSearchRollbackCleanly() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        Role proRole = roleRepository.findByRoleName("PROFESSIONAL").orElseThrow();
        Role custRole = roleRepository.findByRoleName("CUSTOMER").orElseThrow();
        ServiceCategory electrician = categoryRepository.findByCategoryNameIgnoreCase("Electrician").orElseThrow();

        User proUser = new User();
        proUser.setRoleEntity(proRole);
        proUser.setFullName("Test Electrician " + suffix);
        proUser.setEmail("pro-" + suffix + "@takumi.test");
        proUser.setPhone("99000" + suffix.substring(0, 5));
        proUser.setPasswordHash(passwordEncoder.encode("SecretPass123!"));
        proUser.setRole("PROFESSIONAL");
        proUser = userRepository.save(proUser);

        ProfessionalProfile proProfile = new ProfessionalProfile();
        proProfile.setUser(proUser);
        proProfile.setExperienceYears(6);
        proProfile.setVerificationStatus("APPROVED");
        proProfile.setAccountStatus("ACTIVE");
        proProfile = professionalRepository.save(proProfile);

        ProfessionalService proService = new ProfessionalService();
        proService.setProfessional(proProfile);
        proService.setCategory(electrician);
        proService.setBasePrice(new BigDecimal("350.00"));
        proService.setIsAvailable(true);
        professionalServiceRepository.save(proService);

        ServiceLocation loc = new ServiceLocation();
        loc.setProfessional(proProfile);
        loc.setCity("Bengaluru");
        loc.setState("Karnataka");
        loc.setArea("Indiranagar");
        loc.setPostalCode("560038");
        loc.setLatitude(new BigDecimal("12.9784000"));
        loc.setLongitude(new BigDecimal("77.6408000"));
        loc.setServiceRadiusKm(new BigDecimal("15.00"));
        loc.setIsPrimary(true);
        locationRepository.save(loc);

        // Search from nearby Koramangala (~4.3 km away)
        List<ProfessionalSearchProjection> found = searchService.searchApprovedProfessionals(
                electrician.getCategoryId(),
                12.9352,
                77.6245,
                10.0,
                new BigDecimal("500.00"),
                3
        );
        assertThat(found).extracting(ProfessionalSearchProjection::getProfessionalId)
                .contains(proProfile.getProfessionalId());

        // Customer booking + quote + payment + commission ledger
        User custUser = new User();
        custUser.setRoleEntity(custRole);
        custUser.setFullName("Test Customer " + suffix);
        custUser.setEmail("cust-" + suffix + "@takumi.test");
        custUser.setPhone("98000" + suffix.substring(0, 5));
        custUser.setPasswordHash(passwordEncoder.encode("SecretPass123!"));
        custUser.setRole("CUSTOMER");
        custUser = userRepository.save(custUser);

        Booking booking = bookingService.createBooking(
                custUser.getUserId(),
                electrician.getCategoryId(),
                "TKM-TEST-" + suffix,
                "Ceiling fan repair",
                "Test booking description",
                "100 Feet Road, Indiranagar",
                "Indiranagar",
                "560038",
                LocalDate.now().plusDays(1),
                "10:00 AM - 12:00 PM",
                new BigDecimal("350.00")
        );

        BookingQuote quote = bookingService.submitQuote(
                booking.getBookingId(),
                proProfile.getProfessionalId(),
                new BigDecimal("400.00"),
                "Includes capacitor replacement"
        );
        Booking confirmed = bookingService.acceptQuoteAndConfirm(quote.getQuoteId(), custUser.getUserId());
        assertThat(confirmed.getStatus()).isEqualTo("CONFIRMED");

        Payment payment = paymentCommissionService.recordPaymentAndCommission(
                confirmed.getBookingId(),
                "ONLINE",
                new BigDecimal("400.00"),
                "idem-" + suffix,
                "gw-" + suffix
        );
        assertThat(payment.getPaymentStatus()).isEqualTo("PAID");

        List<LedgerEntry> entries = ledgerEntryRepository.findByBookingBookingIdOrderByCreatedAtAsc(confirmed.getBookingId());
        assertThat(entries).hasSize(3);
        assertThat(entries).extracting(LedgerEntry::getEntryType)
                .containsExactly("CUSTOMER_PAYMENT", "PLATFORM_COMMISSION", "PROFESSIONAL_EARNING");
    }
}
