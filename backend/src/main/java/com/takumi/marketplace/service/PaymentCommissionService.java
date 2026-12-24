package com.takumi.marketplace.service;

import com.takumi.marketplace.dto.PaymentDtos.*;
import com.takumi.marketplace.entity.*;
import com.takumi.marketplace.repository.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.*;

@Service
public class PaymentCommissionService {

    private static final BigDecimal DEFAULT_COMMISSION_PCT = new BigDecimal("15.00");
    private static final Set<String> SETTLED_PAYMENT_STATUSES = Set.of("PAID", "CASH_COLLECTED");
    private static final Set<String> ACTIVE_BLOCKING_PAYMENT_STATUSES = Set.of("PENDING", "PENDING_VERIFICATION", "PAID", "CASH_COLLECTED");

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final CommissionRuleRepository commissionRuleRepository;
    private final LedgerEntryRepository ledgerEntryRepository;
    private final PlatformPaymentSettingRepository paymentSettingRepository;
    private final ProfessionalSettlementRepository settlementRepository;
    private final ProfessionalProfileRepository professionalRepository;
    private final UserRepository userRepository;
    private final AdminAuditLogRepository auditLogRepository;
    private final NotificationRepository notificationRepository;

    public PaymentCommissionService(
            PaymentRepository paymentRepository,
            BookingRepository bookingRepository,
            CommissionRuleRepository commissionRuleRepository,
            LedgerEntryRepository ledgerEntryRepository,
            PlatformPaymentSettingRepository paymentSettingRepository,
            ProfessionalSettlementRepository settlementRepository,
            ProfessionalProfileRepository professionalRepository,
            UserRepository userRepository,
            AdminAuditLogRepository auditLogRepository,
            NotificationRepository notificationRepository
    ) {
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.commissionRuleRepository = commissionRuleRepository;
        this.ledgerEntryRepository = ledgerEntryRepository;
        this.paymentSettingRepository = paymentSettingRepository;
        this.settlementRepository = settlementRepository;
        this.professionalRepository = professionalRepository;
        this.userRepository = userRepository;
        this.auditLogRepository = auditLogRepository;
        this.notificationRepository = notificationRepository;
    }

    // Preserved for existing integration tests
    @Transactional
    public Payment recordPaymentAndCommission(
            Long bookingId,
            String paymentMethod,
            BigDecimal grossAmount,
            String idempotencyKey,
            String gatewayTransactionId
    ) {
        if (idempotencyKey != null) {
            Optional<Payment> existing = paymentRepository.findByIdempotencyKey(idempotencyKey);
            if (existing.isPresent()) {
                return existing.get();
            }
        }

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingId));
        if (booking.getProfessional() == null) {
            throw new IllegalStateException("Cannot settle payment for a booking without an assigned professional.");
        }

        Payment payment = new Payment();
        payment.setBooking(booking);
        payment.setCustomer(booking.getCustomer());
        payment.setPaymentMethod(paymentMethod);
        payment.setPaymentStatus("PAID");
        payment.setGrossAmount(grossAmount);
        payment.setCurrency("INR");
        payment.setIdempotencyKey(idempotencyKey);
        payment.setGatewayTransactionId(gatewayTransactionId);
        payment.setPaidAt(OffsetDateTime.now());
        Payment savedPayment = paymentRepository.save(payment);

        recordCommissionLedgerOnce(savedPayment);
        return savedPayment;
    }

    @Transactional(readOnly = true)
    public UpiSettingsResponse getActiveUpiConfig() {
        return paymentSettingRepository.findFirstByIsActiveTrueOrderBySettingIdDesc()
                .filter(s -> s.getUpiId() != null && !s.getUpiId().isBlank() && s.getQrImageUrl() != null && !s.getQrImageUrl().isBlank())
                .map(s -> new UpiSettingsResponse(
                        true,
                        s.getUpiId(),
                        s.getPayeeName(),
                        s.getQrImageUrl(),
                        s.getInstructions(),
                        s.getUpdatedAt()
                ))
                .orElse(new UpiSettingsResponse(false, null, null, null, null, null));
    }

    @Transactional
    public UpiSettingsResponse updateUpiConfig(String adminEmail, UpiSettingsRequest req) {
        User admin = findUser(adminEmail);
        PlatformPaymentSetting setting = paymentSettingRepository.findFirstByIsActiveTrueOrderBySettingIdDesc()
                .orElseGet(PlatformPaymentSetting::new);

        setting.setUpiId(req.upiId().trim());
        setting.setPayeeName(req.payeeName().trim());
        setting.setQrImageUrl(req.qrImageUrl().trim());
        setting.setInstructions(req.instructions() != null ? req.instructions().trim() : null);
        setting.setIsActive(Boolean.TRUE);
        setting.setUpdatedBy(admin);
        PlatformPaymentSetting saved = paymentSettingRepository.save(setting);

        saveAudit(admin, "UPI_SETTINGS_UPDATED", "PLATFORM_PAYMENT_SETTING", String.valueOf(saved.getSettingId()),
                "Updated TAKUMI UPI QR configuration (" + saved.getUpiId() + ").");

        return new UpiSettingsResponse(
                true,
                saved.getUpiId(),
                saved.getPayeeName(),
                saved.getQrImageUrl(),
                saved.getInstructions(),
                saved.getUpdatedAt()
        );
    }

    @Transactional
    public PaymentDetailResponse submitCashPayment(Long bookingId, String customerEmail, CashPaymentRequest req) {
        User customer = findUser(customerEmail);
        Booking booking = findOwnedBooking(bookingId, customer);
        ensureNoBlockingPayment(bookingId);

        Payment payment = new Payment();
        payment.setBooking(booking);
        payment.setCustomer(customer);
        payment.setPaymentMethod("CASH");
        payment.setPaymentStatus("PENDING");
        payment.setGrossAmount(req.amount().setScale(2, RoundingMode.HALF_UP));
        payment.setCurrency("INR");
        payment.setGatewayName("CASH");
        Payment saved = paymentRepository.save(payment);

        if (booking.getProfessional() != null) {
            saveNotification(booking.getProfessional().getUser(), "PROFESSIONAL",
                    "Cash payment selected",
                    customer.getFullName() + " selected Cash Payment for " + booking.getTicketNumber() + ".",
                    "/worker/jobs/" + booking.getBookingId());
        }
        saveAudit(customer, "CASH_PAYMENT_SELECTED", "PAYMENT", String.valueOf(saved.getPaymentId()),
                "Customer selected Cash Payment for " + booking.getTicketNumber());

        return toDetailResponse(saved);
    }

    @Transactional
    public PaymentDetailResponse markCashCollected(Long paymentId, String professionalEmail) {
        User proUser = findUser(professionalEmail);
        ProfessionalProfile pro = professionalRepository.findByUserUserId(proUser.getUserId())
                .orElseThrow(() -> new AccessDeniedException("Professional profile not found."));

        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found: " + paymentId));
        Booking booking = payment.getBooking();

        if (booking.getProfessional() == null || !booking.getProfessional().getProfessionalId().equals(pro.getProfessionalId())) {
            throw new AccessDeniedException("Only the assigned professional can mark cash as collected.");
        }
        if (!"CASH".equals(payment.getPaymentMethod())) {
            throw new IllegalStateException("Only CASH payments can be marked as cash collected.");
        }
        if ("CASH_COLLECTED".equals(payment.getPaymentStatus())) {
            recordCommissionLedgerOnce(payment);
            return toDetailResponse(payment);
        }
        if (!"PENDING".equals(payment.getPaymentStatus())) {
            throw new IllegalStateException("Cash payment cannot be collected from status: " + payment.getPaymentStatus());
        }

        OffsetDateTime now = OffsetDateTime.now();
        payment.setPaymentStatus("CASH_COLLECTED");
        payment.setCollectedByProfessional(pro);
        payment.setCollectedAt(now);
        payment.setPaidAt(now);
        Payment saved = paymentRepository.save(payment);

        recordCommissionLedgerOnce(saved);
        saveAudit(proUser, "CASH_COLLECTED", "PAYMENT", String.valueOf(saved.getPaymentId()),
                "Marked ₹" + saved.getGrossAmount() + " cash collected for " + booking.getTicketNumber());

        return toDetailResponse(saved);
    }

    @Transactional
    public PaymentDetailResponse submitUpiPayment(Long bookingId, String customerEmail, UpiPaymentRequest req) {
        User customer = findUser(customerEmail);
        Booking booking = findOwnedBooking(bookingId, customer);
        ensureNoBlockingPayment(bookingId);

        String utr = req.utrNumber().trim();
        if (paymentRepository.existsByUtrNumberIgnoreCase(utr)) {
            throw new IllegalStateException("This UTR / Transaction ID has already been submitted.");
        }

        Payment payment = new Payment();
        payment.setBooking(booking);
        payment.setCustomer(customer);
        payment.setPaymentMethod("ONLINE");
        payment.setPaymentStatus("PENDING_VERIFICATION");
        payment.setGrossAmount(req.amount().setScale(2, RoundingMode.HALF_UP));
        payment.setCurrency("INR");
        payment.setGatewayName("UPI_QR");
        payment.setUtrNumber(utr);
        payment.setGatewayTransactionId(utr);
        payment.setScreenshotUrl(req.screenshotUrl() != null && !req.screenshotUrl().isBlank() ? req.screenshotUrl().trim() : null);
        Payment saved = paymentRepository.save(payment);

        saveNotification(null, "ADMIN",
                "UPI payment awaiting verification",
                "UTR " + utr + " (₹" + saved.getGrossAmount() + ") submitted for " + booking.getTicketNumber() + ".",
                "/admin/payments");
        saveAudit(customer, "UPI_PAYMENT_SUBMITTED", "PAYMENT", String.valueOf(saved.getPaymentId()),
                "Submitted UPI UTR " + utr + " for " + booking.getTicketNumber());

        return toDetailResponse(saved);
    }

    @Transactional
    public PaymentDetailResponse verifyUpiPayment(Long paymentId, String adminEmail, VerifyUpiPaymentRequest req) {
        User admin = findUser(adminEmail);
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found: " + paymentId));

        if (!"ONLINE".equals(payment.getPaymentMethod())) {
            throw new IllegalStateException("Only online UPI payments require admin verification.");
        }

        String decision = req.decision().trim().toUpperCase();
        if ("PAID".equals(payment.getPaymentStatus()) && "APPROVE".equals(decision)) {
            recordCommissionLedgerOnce(payment);
            return toDetailResponse(payment);
        }
        if (!"PENDING_VERIFICATION".equals(payment.getPaymentStatus())) {
            throw new IllegalStateException("Payment is already processed with status: " + payment.getPaymentStatus());
        }

        OffsetDateTime now = OffsetDateTime.now();
        if ("APPROVE".equals(decision)) {
            payment.setPaymentStatus("PAID");
            payment.setPaidAt(now);
            payment.setVerifiedBy(admin);
            payment.setVerifiedAt(now);
            payment.setRejectionReason(null);
            Payment saved = paymentRepository.save(payment);

            recordCommissionLedgerOnce(saved);
            saveNotification(saved.getCustomer(), "CUSTOMER",
                    "Payment verified",
                    "Your UPI payment for " + saved.getBooking().getTicketNumber() + " has been approved.",
                    "/customer/bookings/" + saved.getBooking().getBookingId());
            saveAudit(admin, "UPI_PAYMENT_APPROVED", "PAYMENT", String.valueOf(saved.getPaymentId()),
                    "Approved UPI payment UTR " + saved.getUtrNumber() + " for " + saved.getBooking().getTicketNumber());
            return toDetailResponse(saved);
        } else {
            if (req.rejectionReason() == null || req.rejectionReason().isBlank()) {
                throw new IllegalArgumentException("Rejection reason is required when rejecting a payment.");
            }
            payment.setPaymentStatus("REJECTED");
            payment.setRejectionReason(req.rejectionReason().trim());
            payment.setVerifiedBy(admin);
            payment.setVerifiedAt(now);
            Payment saved = paymentRepository.save(payment);

            saveNotification(saved.getCustomer(), "CUSTOMER",
                    "UPI payment rejected",
                    "Payment for " + saved.getBooking().getTicketNumber() + " was rejected: " + saved.getRejectionReason(),
                    "/customer/bookings/" + saved.getBooking().getBookingId());
            saveAudit(admin, "UPI_PAYMENT_REJECTED", "PAYMENT", String.valueOf(saved.getPaymentId()),
                    "Rejected UPI payment UTR " + saved.getUtrNumber() + ": " + saved.getRejectionReason());
            return toDetailResponse(saved);
        }
    }

    @Transactional(readOnly = true)
    public List<PaymentDetailResponse> getPaymentsForBooking(Long bookingId, String actorEmail) {
        User actor = findUser(actorEmail);
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingId));

        boolean isAdmin = "ADMIN".equals(actor.getRole());
        boolean isOwner = booking.getCustomer().getUserId().equals(actor.getUserId());
        boolean isAssignedPro = booking.getProfessional() != null
                && booking.getProfessional().getUser().getUserId().equals(actor.getUserId());

        if (!isAdmin && !isOwner && !isAssignedPro) {
            throw new AccessDeniedException("You do not have permission to view payments for this booking.");
        }
        return paymentRepository.findByBookingBookingIdOrderByCreatedAtDesc(bookingId)
                .stream().map(this::toDetailResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentDetailResponse> listAllPaymentsForAdmin(String method, String status) {
        List<Payment> payments;
        if (status != null && !status.isBlank()) {
            payments = paymentRepository.findByPaymentStatusOrderByCreatedAtDesc(status.trim().toUpperCase());
        } else if (method != null && !method.isBlank()) {
            payments = paymentRepository.findByPaymentMethodOrderByCreatedAtDesc(method.trim().toUpperCase());
        } else {
            payments = paymentRepository.findAllByOrderByCreatedAtDesc();
        }
        return payments.stream().map(this::toDetailResponse).toList();
    }

    @Transactional(readOnly = true)
    public AdminSettlementOverviewResponse getSettlementOverview() {
        List<Payment> allPayments = paymentRepository.findAllByOrderByCreatedAtDesc();
        List<ProfessionalSettlement> allSettlements = settlementRepository.findAllByOrderByCreatedAtDesc();

        Map<Long, BigDecimal> grossByPro = new HashMap<>();
        Map<Long, BigDecimal> commByPro = new HashMap<>();
        Map<Long, BigDecimal> earnByPro = new HashMap<>();
        Map<Long, String> nameByPro = new HashMap<>();

        BigDecimal totalCommission = BigDecimal.ZERO;
        BigDecimal totalEarnings = BigDecimal.ZERO;

        for (Payment p : allPayments) {
            if (!SETTLED_PAYMENT_STATUSES.contains(p.getPaymentStatus())) continue;
            ProfessionalProfile pro = p.getBooking().getProfessional();
            if (pro == null) continue;
            Long proId = pro.getProfessionalId();
            nameByPro.putIfAbsent(proId, pro.getUser().getFullName());

            BigDecimal gross = p.getGrossAmount();
            BigDecimal comm = calculateFifteenPercentCommission(gross);
            BigDecimal net = gross.subtract(comm);

            grossByPro.merge(proId, gross, BigDecimal::add);
            commByPro.merge(proId, comm, BigDecimal::add);
            earnByPro.merge(proId, net, BigDecimal::add);

            totalCommission = totalCommission.add(comm);
            totalEarnings = totalEarnings.add(net);
        }

        Map<Long, BigDecimal> settledPaidByPro = new HashMap<>();
        BigDecimal totalSettledPaid = BigDecimal.ZERO;
        for (ProfessionalSettlement s : allSettlements) {
            Long proId = s.getProfessional().getProfessionalId();
            nameByPro.putIfAbsent(proId, s.getProfessional().getUser().getFullName());
            if ("PAID".equals(s.getSettlementStatus())) {
                settledPaidByPro.merge(proId, s.getNetPayoutAmount(), BigDecimal::add);
                totalSettledPaid = totalSettledPaid.add(s.getNetPayoutAmount());
            }
        }

        List<ProfessionalPayableSummary> summaries = nameByPro.entrySet().stream()
                .map(e -> {
                    Long proId = e.getKey();
                    BigDecimal gross = grossByPro.getOrDefault(proId, BigDecimal.ZERO);
                    BigDecimal comm = commByPro.getOrDefault(proId, BigDecimal.ZERO);
                    BigDecimal earn = earnByPro.getOrDefault(proId, BigDecimal.ZERO);
                    BigDecimal paid = settledPaidByPro.getOrDefault(proId, BigDecimal.ZERO);
                    BigDecimal payable = earn.subtract(paid).max(BigDecimal.ZERO);
                    return new ProfessionalPayableSummary(proId, e.getValue(), gross, comm, earn, paid, payable);
                })
                .sorted(Comparator.comparing(ProfessionalPayableSummary::payableBalance).reversed())
                .toList();

        List<SettlementResponse> settlementDtos = allSettlements.stream()
                .map(this::toSettlementResponse)
                .toList();

        return new AdminSettlementOverviewResponse(
                totalCommission,
                totalEarnings,
                totalSettledPaid,
                summaries,
                settlementDtos
        );
    }

    @Transactional
    public SettlementResponse createSettlement(String adminEmail, CreateSettlementRequest req) {
        User admin = findUser(adminEmail);
        ProfessionalProfile pro = professionalRepository.findById(req.professionalId())
                .orElseThrow(() -> new IllegalArgumentException("Professional not found: " + req.professionalId()));

        AdminSettlementOverviewResponse overview = getSettlementOverview();
        ProfessionalPayableSummary summary = overview.professionals().stream()
                .filter(p -> p.professionalId().equals(req.professionalId()))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("No payable earnings found for this professional."));

        if (summary.payableBalance().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException("No remaining payable balance for this professional.");
        }

        BigDecimal alreadySettledGross = settlementRepository.findByProfessionalProfessionalIdOrderByPeriodEndDesc(pro.getProfessionalId())
                .stream()
                .filter(s -> "PAID".equals(s.getSettlementStatus()) || "PENDING".equals(s.getSettlementStatus()))
                .map(ProfessionalSettlement::getNetPayoutAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal pendingNet = summary.totalProfessionalEarnings().subtract(alreadySettledGross).max(BigDecimal.ZERO);
        if (pendingNet.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException("All earnings already have pending or paid settlements.");
        }

        BigDecimal grossBatch = pendingNet.divide(new BigDecimal("0.85"), 2, RoundingMode.HALF_UP);
        BigDecimal commBatch = grossBatch.subtract(pendingNet);

        ProfessionalSettlement settlement = new ProfessionalSettlement();
        settlement.setProfessional(pro);
        settlement.setSettlementReference("SET-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        settlement.setPeriodStart(req.periodStart());
        settlement.setPeriodEnd(req.periodEnd());
        settlement.setGrossAmount(grossBatch);
        settlement.setCommissionDeducted(commBatch);
        settlement.setRefundDeducted(BigDecimal.ZERO);
        settlement.setNetPayoutAmount(pendingNet);
        settlement.setSettlementStatus("PENDING");
        settlement.setPayoutMethod(req.payoutMethod() != null ? req.payoutMethod().trim() : "BANK_TRANSFER");
        ProfessionalSettlement saved = settlementRepository.save(settlement);

        saveAudit(admin, "SETTLEMENT_CREATED", "PROFESSIONAL_SETTLEMENT", saved.getSettlementReference(),
                "Created PENDING settlement of ₹" + saved.getNetPayoutAmount() + " for " + pro.getUser().getFullName());

        return toSettlementResponse(saved);
    }

    @Transactional
    public SettlementResponse markSettlementPaid(Long settlementId, String adminEmail, MarkSettlementPaidRequest req) {
        User admin = findUser(adminEmail);
        ProfessionalSettlement settlement = settlementRepository.findById(settlementId)
                .orElseThrow(() -> new IllegalArgumentException("Settlement not found: " + settlementId));

        if ("PAID".equals(settlement.getSettlementStatus())) {
            return toSettlementResponse(settlement);
        }

        settlement.setSettlementStatus("PAID");
        settlement.setPayoutMethod(req.payoutMethod().trim());
        settlement.setPayoutReference(req.payoutReference().trim());
        settlement.setSettledAt(OffsetDateTime.now());
        ProfessionalSettlement saved = settlementRepository.save(settlement);

        LedgerEntry payoutEntry = new LedgerEntry();
        payoutEntry.setProfessional(saved.getProfessional());
        payoutEntry.setSettlement(saved);
        payoutEntry.setEntryType("SETTLEMENT_PAYOUT");
        payoutEntry.setDirection("DEBIT");
        payoutEntry.setAmount(saved.getNetPayoutAmount());
        payoutEntry.setCurrency("INR");
        payoutEntry.setDescription("Settlement payout " + saved.getSettlementReference() + " (" + saved.getPayoutReference() + ")");
        ledgerEntryRepository.save(payoutEntry);

        saveAudit(admin, "SETTLEMENT_PAID", "PROFESSIONAL_SETTLEMENT", saved.getSettlementReference(),
                "Marked settlement " + saved.getSettlementReference() + " as PAID (ref: " + saved.getPayoutReference() + ")");

        return toSettlementResponse(saved);
    }

    public BigDecimal calculateCommission(BigDecimal grossAmount, CommissionRule rule) {
        BigDecimal commission = switch (rule.getCommissionType()) {
            case "FLAT" -> rule.getFlatFee();
            case "HYBRID" -> grossAmount.multiply(rule.getPercentageRate())
                    .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP)
                    .add(rule.getFlatFee());
            default -> grossAmount.multiply(rule.getPercentageRate())
                    .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        };

        if (rule.getMinCommission() != null && commission.compareTo(rule.getMinCommission()) < 0) {
            commission = rule.getMinCommission();
        }
        if (rule.getMaxCommission() != null && commission.compareTo(rule.getMaxCommission()) > 0) {
            commission = rule.getMaxCommission();
        }
        return commission.min(grossAmount);
    }

    private BigDecimal calculateFifteenPercentCommission(BigDecimal grossAmount) {
        return grossAmount.multiply(DEFAULT_COMMISSION_PCT)
                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
    }

    private void recordCommissionLedgerOnce(Payment payment) {
        if (ledgerEntryRepository.existsByPaymentPaymentIdAndEntryType(payment.getPaymentId(), "PLATFORM_COMMISSION")) {
            return;
        }
        Booking booking = payment.getBooking();
        if (booking.getProfessional() == null) {
            return;
        }

        CommissionRule rule = commissionRuleRepository
                .findFirstByCategoryCategoryIdAndIsActiveTrueOrderByEffectiveFromDesc(booking.getCategory().getCategoryId())
                .or(() -> commissionRuleRepository.findFirstByCategoryIsNullAndIsActiveTrueOrderByEffectiveFromDesc())
                .orElse(null);

        BigDecimal commission = rule != null
                ? calculateCommission(payment.getGrossAmount(), rule)
                : calculateFifteenPercentCommission(payment.getGrossAmount());
        BigDecimal professionalNet = payment.getGrossAmount().subtract(commission);

        saveLedger(booking, payment, booking.getProfessional(), rule, "CUSTOMER_PAYMENT", "CREDIT",
                payment.getGrossAmount(), "Customer payment received (" + payment.getPaymentMethod() + ")");
        saveLedger(booking, payment, booking.getProfessional(), rule, "PLATFORM_COMMISSION", "CREDIT",
                commission, "TAKUMI platform commission (15%)");
        saveLedger(booking, payment, booking.getProfessional(), rule, "PROFESSIONAL_EARNING", "CREDIT",
                professionalNet, "Net professional earning (85%)");
    }

    private Booking findOwnedBooking(Long bookingId, User customer) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingId));
        if (!booking.getCustomer().getUserId().equals(customer.getUserId())) {
            throw new AccessDeniedException("You can only submit payment details for your own bookings.");
        }
        if (booking.getProfessional() == null) {
            throw new IllegalStateException("Cannot submit payment before a professional is assigned.");
        }
        return booking;
    }

    private void ensureNoBlockingPayment(Long bookingId) {
        boolean exists = paymentRepository.findByBookingBookingIdOrderByCreatedAtDesc(bookingId).stream()
                .anyMatch(p -> ACTIVE_BLOCKING_PAYMENT_STATUSES.contains(p.getPaymentStatus()));
        if (exists) {
            throw new IllegalStateException("A payment is already pending or completed for this booking.");
        }
    }

    private User findUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + email));
    }

    private void saveLedger(
            Booking booking,
            Payment payment,
            ProfessionalProfile professional,
            CommissionRule rule,
            String entryType,
            String direction,
            BigDecimal amount,
            String description
    ) {
        LedgerEntry entry = new LedgerEntry();
        entry.setBooking(booking);
        entry.setPayment(payment);
        entry.setProfessional(professional);
        entry.setCommissionRule(rule);
        entry.setEntryType(entryType);
        entry.setDirection(direction);
        entry.setAmount(amount);
        entry.setCurrency("INR");
        entry.setDescription(description);
        ledgerEntryRepository.save(entry);
    }

    private void saveNotification(User user, String targetRole, String title, String message, String linkUrl) {
        Notification n = new Notification();
        n.setUser(user);
        n.setTargetRole(targetRole);
        n.setTitle(title);
        n.setMessage(message);
        n.setLinkUrl(linkUrl);
        notificationRepository.save(n);
    }

    private void saveAudit(User actor, String actionType, String entityType, String entityId, String summary) {
        AdminAuditLog log = new AdminAuditLog();
        log.setActorUser(actor);
        log.setActorLabel(actor.getFullName() + " (" + actor.getRole() + ")");
        log.setActionType(actionType);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setSummary(summary);
        auditLogRepository.save(log);
    }

    private PaymentDetailResponse toDetailResponse(Payment p) {
        Booking b = p.getBooking();
        BigDecimal gross = p.getGrossAmount();
        boolean settled = SETTLED_PAYMENT_STATUSES.contains(p.getPaymentStatus());
        BigDecimal comm = settled ? calculateFifteenPercentCommission(gross) : null;
        BigDecimal proNet = settled ? gross.subtract(comm) : null;

        return new PaymentDetailResponse(
                p.getPaymentId(),
                b.getBookingId(),
                b.getTicketNumber(),
                p.getCustomer().getUserId(),
                p.getCustomer().getFullName(),
                b.getProfessional() != null ? b.getProfessional().getProfessionalId() : null,
                b.getProfessional() != null ? b.getProfessional().getUser().getFullName() : null,
                p.getPaymentMethod(),
                p.getPaymentStatus(),
                gross,
                comm,
                proNet,
                p.getCurrency(),
                p.getUtrNumber(),
                p.getScreenshotUrl(),
                p.getRejectionReason(),
                p.getPaidAt(),
                p.getCollectedAt(),
                p.getVerifiedAt(),
                p.getCreatedAt()
        );
    }

    private SettlementResponse toSettlementResponse(ProfessionalSettlement s) {
        return new SettlementResponse(
                s.getSettlementId(),
                s.getProfessional().getProfessionalId(),
                s.getProfessional().getUser().getFullName(),
                s.getSettlementReference(),
                s.getPeriodStart(),
                s.getPeriodEnd(),
                s.getGrossAmount(),
                s.getCommissionDeducted(),
                s.getNetPayoutAmount(),
                s.getSettlementStatus(),
                s.getPayoutMethod(),
                s.getPayoutReference(),
                s.getSettledAt(),
                s.getCreatedAt()
        );
    }
}
