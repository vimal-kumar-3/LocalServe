package com.takumi.marketplace.service;

import com.takumi.marketplace.dto.BookingDtos.*;
import com.takumi.marketplace.entity.*;
import com.takumi.marketplace.repository.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class BookingService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Set<String> ALLOWED_TRANSITIONS = Set.of(
            "ON_THE_WAY", "ARRIVED", "IN_PROGRESS", "COMPLETED", "CANCELLED"
    );

    private final BookingRepository bookingRepository;
    private final BookingQuoteRepository quoteRepository;
    private final BookingStatusHistoryRepository historyRepository;
    private final UserRepository userRepository;
    private final ServiceCategoryRepository categoryRepository;
    private final ProfessionalProfileRepository professionalRepository;
    private final ProfessionalServiceRepository professionalServiceRepository;
    private final ReviewRepository reviewRepository;
    private final NotificationRepository notificationRepository;
    private final AdminAuditLogRepository auditLogRepository;

    public BookingService(
            BookingRepository bookingRepository,
            BookingQuoteRepository quoteRepository,
            BookingStatusHistoryRepository historyRepository,
            UserRepository userRepository,
            ServiceCategoryRepository categoryRepository,
            ProfessionalProfileRepository professionalRepository,
            ProfessionalServiceRepository professionalServiceRepository,
            ReviewRepository reviewRepository,
            NotificationRepository notificationRepository,
            AdminAuditLogRepository auditLogRepository
    ) {
        this.bookingRepository = bookingRepository;
        this.quoteRepository = quoteRepository;
        this.historyRepository = historyRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.professionalRepository = professionalRepository;
        this.professionalServiceRepository = professionalServiceRepository;
        this.reviewRepository = reviewRepository;
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
    }

    // Preserved signature for existing integration tests
    @Transactional
    public Booking createBooking(
            Long customerId,
            Long categoryId,
            String ticketNumber,
            String workType,
            String description,
            String serviceAddress,
            String area,
            String postalCode,
            LocalDate scheduledDate,
            String timeSlot,
            BigDecimal estimatedPrice
    ) {
        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + customerId));
        ServiceCategory category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + categoryId));

        Booking booking = new Booking();
        booking.setTicketNumber(ticketNumber);
        booking.setCustomer(customer);
        booking.setCategory(category);
        booking.setWorkType(workType);
        booking.setDescription(description);
        booking.setServiceAddress(serviceAddress);
        booking.setArea(area);
        booking.setPostalCode(postalCode);
        booking.setScheduledDate(scheduledDate);
        booking.setTimeSlot(timeSlot);
        booking.setStartOtp(String.format("%04d", RANDOM.nextInt(10000)));
        booking.setEstimatedPrice(estimatedPrice != null ? estimatedPrice : category.getStartingPrice());
        booking.setStatus("REQUESTED");

        Booking saved = bookingRepository.save(booking);
        recordHistory(saved, null, "REQUESTED", customer, "Booking request created.");
        return saved;
    }

    @Transactional
    public BookingResponse createCustomerBooking(String customerEmail, CreateBookingRequest req) {
        User customer = findUserByEmail(customerEmail);
        ServiceCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + req.categoryId()));

        String ticketNumber = "TKM-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Booking booking = createBooking(
                customer.getUserId(),
                category.getCategoryId(),
                ticketNumber,
                req.workType().trim(),
                req.description(),
                req.serviceAddress().trim(),
                req.area(),
                req.postalCode(),
                req.scheduledDate(),
                req.timeSlot().trim(),
                req.estimatedPrice()
        );
        booking.setLandmark(req.landmark());
        booking.setLatitude(req.latitude());
        booking.setLongitude(req.longitude());
        Booking saved = bookingRepository.save(booking);

        saveNotification(customer, "CUSTOMER", "Booking ticket created",
                "Ticket " + saved.getTicketNumber() + " sent to verified " + category.getCategoryName() + " professionals.",
                "/customer/bookings/" + saved.getBookingId());
        saveAudit(customer, "BOOKING_CREATED", "BOOKING", saved.getTicketNumber(),
                "Created " + category.getCategoryName() + " booking request.");

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getCustomerBookings(String customerEmail) {
        User customer = findUserByEmail(customerEmail);
        return bookingRepository.findByCustomerUserIdOrderByCreatedAtDesc(customer.getUserId())
                .stream().map(b -> toResponse(b, true)).toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getAvailableBookingsForProfessional(String professionalEmail) {
        ProfessionalProfile pro = findApprovedProfessionalByEmail(professionalEmail);
        List<Long> categoryIds = professionalServiceRepository.findByProfessionalProfessionalId(pro.getProfessionalId())
                .stream()
                .filter(ps -> Boolean.TRUE.equals(ps.getIsAvailable()))
                .map(ps -> ps.getCategory().getCategoryId())
                .toList();

        return categoryIds.stream()
                .flatMap(catId -> bookingRepository.findByCategoryCategoryIdAndStatusOrderByCreatedAtDesc(catId, "REQUESTED").stream())
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getAssignedBookingsForProfessional(String professionalEmail) {
        ProfessionalProfile pro = findProfessionalByEmail(professionalEmail);
        return bookingRepository.findByProfessionalProfessionalIdOrderByScheduledDateAsc(pro.getProfessionalId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingForActor(Long bookingId, String actorEmail) {
        User actor = findUserByEmail(actorEmail);
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingId));
        enforceBookingReadAccess(booking, actor);
        boolean isCustomerOwner = booking.getCustomer().getUserId().equals(actor.getUserId());
        return toResponse(booking, isCustomerOwner);
    }

    @Transactional
    public BookingResponse acceptBooking(Long bookingId, String professionalEmail) {
        ProfessionalProfile pro = findApprovedProfessionalByEmail(professionalEmail);
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingId));

        if (!"REQUESTED".equals(booking.getStatus()) || booking.getProfessional() != null) {
            throw new IllegalStateException("Booking has already been accepted or is no longer open.");
        }

        boolean offersCategory = professionalServiceRepository.findByProfessionalProfessionalId(pro.getProfessionalId())
                .stream()
                .anyMatch(ps -> Boolean.TRUE.equals(ps.getIsAvailable())
                        && ps.getCategory().getCategoryId().equals(booking.getCategory().getCategoryId()));
        if (!offersCategory) {
            throw new AccessDeniedException("This booking does not match your registered service category.");
        }

        booking.setProfessional(pro);
        booking.setStatus("ACCEPTED");
        booking.setAcceptedAt(OffsetDateTime.now());
        if (booking.getStartOtp() == null || booking.getStartOtp().isBlank()) {
            booking.setStartOtp(String.format("%04d", RANDOM.nextInt(10000)));
        }
        Booking saved = bookingRepository.save(booking);

        recordHistory(saved, "REQUESTED", "ACCEPTED", pro.getUser(), "Accepted by " + pro.getUser().getFullName() + ".");
        saveNotification(saved.getCustomer(), "CUSTOMER", "Professional accepted your ticket",
                pro.getUser().getFullName() + " accepted " + saved.getTicketNumber() + ".",
                "/customer/bookings/" + saved.getBookingId());
        saveAudit(pro.getUser(), "BOOKING_ACCEPTED", "BOOKING", saved.getTicketNumber(),
                "Accepted booking #" + saved.getBookingId());

        return toResponse(saved);
    }

    // Preserved signature for existing integration tests
    @Transactional
    public BookingQuote submitQuote(Long bookingId, Long professionalId, BigDecimal amount, String scopeNotes) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingId));
        ProfessionalProfile pro = professionalRepository.findById(professionalId)
                .orElseThrow(() -> new IllegalArgumentException("Professional not found: " + professionalId));

        if (!"APPROVED".equals(pro.getVerificationStatus()) || !"ACTIVE".equals(pro.getAccountStatus())) {
            throw new IllegalStateException("Only approved and active professionals can submit quotes.");
        }

        BookingQuote quote = new BookingQuote();
        quote.setBooking(booking);
        quote.setProfessional(pro);
        quote.setQuotedAmount(amount);
        quote.setScopeNotes(scopeNotes);
        quote.setStatus("PENDING");
        BookingQuote savedQuote = quoteRepository.save(quote);

        String previous = booking.getStatus();
        booking.setStatus("QUOTED");
        bookingRepository.save(booking);
        recordHistory(booking, previous, "QUOTED", pro.getUser(), "Quotation submitted: " + amount);
        return savedQuote;
    }

    @Transactional
    public BookingQuoteResponse submitQuoteForBooking(Long bookingId, String professionalEmail, SubmitQuoteRequest req) {
        ProfessionalProfile pro = findApprovedProfessionalByEmail(professionalEmail);
        BookingQuote quote = submitQuote(bookingId, pro.getProfessionalId(), req.quotedAmount(), req.scopeNotes());
        if (req.estimatedDurationMinutes() != null) {
            quote.setEstimatedDurationMinutes(req.estimatedDurationMinutes());
            quote = quoteRepository.save(quote);
        }
        return toQuoteResponse(quote);
    }

    // Preserved signature for existing integration tests
    @Transactional
    public Booking acceptQuoteAndConfirm(Long quoteId, Long customerUserId) {
        BookingQuote quote = quoteRepository.findById(quoteId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found: " + quoteId));
        Booking booking = quote.getBooking();
        User customer = userRepository.findById(customerUserId)
                .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + customerUserId));

        if (!booking.getCustomer().getUserId().equals(customer.getUserId())) {
            throw new AccessDeniedException("Only the booking customer can accept a quote.");
        }

        quote.setStatus("ACCEPTED");
        quote.setRespondedAt(OffsetDateTime.now());
        quoteRepository.save(quote);

        String previous = booking.getStatus();
        booking.setProfessional(quote.getProfessional());
        booking.setFinalPrice(quote.getQuotedAmount());
        booking.setStatus("CONFIRMED");
        booking.setAcceptedAt(OffsetDateTime.now());
        Booking saved = bookingRepository.save(booking);

        recordHistory(saved, previous, "CONFIRMED", customer, "Customer accepted quote #" + quoteId);
        return saved;
    }

    @Transactional
    public BookingResponse acceptQuoteAsCustomer(Long quoteId, String customerEmail) {
        User customer = findUserByEmail(customerEmail);
        return toResponse(acceptQuoteAndConfirm(quoteId, customer.getUserId()), true);
    }

    @Transactional
    public BookingResponse verifyOtpAndStartWork(Long bookingId, String professionalEmail, String otp) {
        ProfessionalProfile pro = findProfessionalByEmail(professionalEmail);
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingId));

        if (booking.getProfessional() == null
                || !booking.getProfessional().getProfessionalId().equals(pro.getProfessionalId())) {
            throw new AccessDeniedException("Only the assigned professional can verify the start OTP.");
        }
        if (Boolean.TRUE.equals(booking.getOtpVerified())
                || Set.of("IN_PROGRESS", "COMPLETED", "CANCELLED", "REJECTED").contains(booking.getStatus())) {
            throw new IllegalStateException("Start OTP has already been verified or booking is no longer awaiting start.");
        }
        if (booking.getStartOtp() == null || booking.getStartOtp().isBlank()) {
            throw new IllegalStateException("Start OTP is not available for this booking.");
        }
        if (!booking.getStartOtp().equals(otp.trim())) {
            throw new IllegalArgumentException("Invalid start OTP.");
        }

        String previous = booking.getStatus();
        booking.setOtpVerified(Boolean.TRUE);
        booking.setStatus("IN_PROGRESS");
        Booking saved = bookingRepository.save(booking);

        recordHistory(saved, previous, "IN_PROGRESS", pro.getUser(), "Start OTP verified. Work started.");
        return toResponse(saved);
    }

    @Transactional
    public BookingResponse advanceBookingStatus(Long bookingId, String actorEmail, String nextStatus, String note) {
        User actor = findUserByEmail(actorEmail);
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingId));

        String normalized = nextStatus.trim().toUpperCase();
        if (!ALLOWED_TRANSITIONS.contains(normalized)) {
            throw new IllegalArgumentException("Unsupported status transition: " + nextStatus);
        }

        boolean isAdmin = "ADMIN".equals(actor.getRole());
        boolean isCustomerOwner = booking.getCustomer().getUserId().equals(actor.getUserId());
        boolean isAssignedPro = booking.getProfessional() != null
                && booking.getProfessional().getUser().getUserId().equals(actor.getUserId());

        if ("CANCELLED".equals(normalized)) {
            if (!isCustomerOwner && !isAssignedPro && !isAdmin) {
                throw new AccessDeniedException("Not authorized to cancel this booking.");
            }
            booking.setCancelledAt(OffsetDateTime.now());
            booking.setCancellationReason(note);
        } else {
            if (!isAssignedPro && !isAdmin) {
                throw new AccessDeniedException("Only the assigned professional or admin can update job progress.");
            }
        }

        String previous = booking.getStatus();
        booking.setStatus(normalized);
        if ("COMPLETED".equals(normalized)) {
            booking.setCompletedAt(OffsetDateTime.now());
            if (booking.getProfessional() != null) {
                ProfessionalProfile pro = booking.getProfessional();
                pro.setJobsCompleted((pro.getJobsCompleted() != null ? pro.getJobsCompleted() : 0) + 1);
                professionalRepository.save(pro);
            }
        }

        Booking saved = bookingRepository.save(booking);
        recordHistory(saved, previous, normalized, actor, note != null ? note : "Status updated to " + normalized);
        saveAudit(actor, "BOOKING_STATUS_UPDATED", "BOOKING", saved.getTicketNumber(),
                "Updated status from " + previous + " to " + normalized);

        return toResponse(saved);
    }

    @Transactional
    public void submitReview(Long bookingId, String customerEmail, SubmitReviewRequest req) {
        User customer = findUserByEmail(customerEmail);
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingId));

        if (!booking.getCustomer().getUserId().equals(customer.getUserId())) {
            throw new AccessDeniedException("Only the booking customer can submit a review.");
        }
        if (!"COMPLETED".equals(booking.getStatus())) {
            throw new IllegalStateException("Reviews can only be submitted for completed bookings.");
        }
        if (booking.getProfessional() == null) {
            throw new IllegalStateException("Cannot review a booking without an assigned professional.");
        }
        if (reviewRepository.existsByBookingBookingId(bookingId)) {
            throw new IllegalStateException("A review has already been submitted for this booking.");
        }

        ProfessionalProfile pro = booking.getProfessional();
        Review review = new Review();
        review.setBooking(booking);
        review.setCustomer(customer);
        review.setProfessional(pro);
        review.setRating(req.rating());
        review.setComment(req.comment());
        reviewRepository.save(review);

        List<Review> allReviews = reviewRepository.findByProfessionalProfessionalIdAndIsVisibleTrueOrderByCreatedAtDesc(pro.getProfessionalId());
        double avg = allReviews.stream().mapToInt(r -> r.getRating().intValue()).average().orElse(req.rating());
        pro.setTotalReviews(allReviews.size());
        pro.setAverageRating(BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP));
        professionalRepository.save(pro);
    }

    private void enforceBookingReadAccess(Booking booking, User actor) {
        if ("ADMIN".equals(actor.getRole())) return;
        if (booking.getCustomer().getUserId().equals(actor.getUserId())) return;
        if (booking.getProfessional() != null && booking.getProfessional().getUser().getUserId().equals(actor.getUserId())) return;
        throw new AccessDeniedException("You do not have permission to view this booking.");
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + email));
    }

    private ProfessionalProfile findProfessionalByEmail(String email) {
        User user = findUserByEmail(email);
        return professionalRepository.findByUserUserId(user.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("Professional profile not found for user."));
    }

    private ProfessionalProfile findApprovedProfessionalByEmail(String email) {
        ProfessionalProfile pro = findProfessionalByEmail(email);
        if (!"APPROVED".equals(pro.getVerificationStatus()) || !"ACTIVE".equals(pro.getAccountStatus())) {
            throw new AccessDeniedException("Only approved and active professionals can perform this action.");
        }
        return pro;
    }

    private void recordHistory(Booking booking, String previousStatus, String newStatus, User actor, String note) {
        BookingStatusHistory history = new BookingStatusHistory();
        history.setBooking(booking);
        history.setPreviousStatus(previousStatus);
        history.setNewStatus(newStatus);
        history.setChangedByUser(actor);
        history.setNote(note);
        historyRepository.save(history);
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

    public BookingResponse toResponse(Booking b) {
        return toResponse(b, false);
    }

    public BookingResponse toResponse(Booking b, boolean includeCustomerOtp) {
        List<BookingStatusHistoryResponse> timeline = historyRepository
                .findByBookingBookingIdOrderByCreatedAtAsc(b.getBookingId())
                .stream()
                .map(h -> new BookingStatusHistoryResponse(
                        h.getHistoryId(), h.getPreviousStatus(), h.getNewStatus(), h.getNote(), h.getCreatedAt()
                ))
                .toList();

        List<BookingQuoteResponse> quotes = quoteRepository
                .findByBookingBookingIdOrderByCreatedAtDesc(b.getBookingId())
                .stream()
                .map(this::toQuoteResponse)
                .toList();

        boolean otpActive = includeCustomerOtp
                && !Boolean.TRUE.equals(b.getOtpVerified())
                && Set.of("ACCEPTED", "CONFIRMED", "ON_THE_WAY", "ARRIVED").contains(b.getStatus());

        return new BookingResponse(
                b.getBookingId(),
                b.getTicketNumber(),
                b.getCustomer().getUserId(),
                b.getCustomer().getFullName(),
                b.getProfessional() != null ? b.getProfessional().getProfessionalId() : null,
                b.getProfessional() != null ? b.getProfessional().getUser().getFullName() : null,
                b.getCategory().getCategoryId(),
                b.getCategory().getCategoryName(),
                b.getWorkType(),
                b.getDescription(),
                b.getServiceAddress(),
                b.getLandmark(),
                b.getArea(),
                b.getPostalCode(),
                b.getScheduledDate(),
                b.getTimeSlot(),
                otpActive ? b.getStartOtp() : null,
                b.getOtpVerified(),
                b.getEstimatedPrice(),
                b.getFinalPrice(),
                b.getStatus(),
                b.getAcceptedAt(),
                b.getCompletedAt(),
                b.getCreatedAt(),
                timeline,
                quotes
        );
    }

    private BookingQuoteResponse toQuoteResponse(BookingQuote q) {
        return new BookingQuoteResponse(
                q.getQuoteId(),
                q.getProfessional().getProfessionalId(),
                q.getProfessional().getUser().getFullName(),
                q.getQuotedAmount(),
                q.getScopeNotes(),
                q.getEstimatedDurationMinutes(),
                q.getStatus(),
                q.getCreatedAt()
        );
    }
}
