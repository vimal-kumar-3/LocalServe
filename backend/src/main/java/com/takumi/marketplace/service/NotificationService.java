package com.takumi.marketplace.service;

import com.takumi.marketplace.dto.NotificationDtos.NotificationResponse;
import com.takumi.marketplace.entity.Notification;
import com.takumi.marketplace.entity.User;
import com.takumi.marketplace.repository.NotificationRepository;
import com.takumi.marketplace.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getNotificationsForUser(String email) {
        User user = findUser(email);
        return notificationRepository.findForUserOrRole(user.getUserId(), user.getRole())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public NotificationResponse markAsRead(Long notificationId, String email) {
        User user = findUser(email);
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found: " + notificationId));

        boolean belongsToUser = n.getUser() != null && n.getUser().getUserId().equals(user.getUserId());
        boolean belongsToRole = n.getUser() == null && user.getRole().equals(n.getTargetRole());
        if (!belongsToUser && !belongsToRole) {
            throw new AccessDeniedException("Cannot modify another user's notification.");
        }

        n.setIsRead(Boolean.TRUE);
        n.setReadAt(OffsetDateTime.now());
        return toResponse(notificationRepository.save(n));
    }

    @Transactional
    public void markAllAsRead(String email) {
        User user = findUser(email);
        List<Notification> list = notificationRepository.findForUserOrRole(user.getUserId(), user.getRole());
        OffsetDateTime now = OffsetDateTime.now();
        for (Notification n : list) {
            if (!Boolean.TRUE.equals(n.getIsRead())) {
                n.setIsRead(Boolean.TRUE);
                n.setReadAt(now);
            }
        }
        notificationRepository.saveAll(list);
    }

    private User findUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + email));
    }

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(
                n.getNotificationId(),
                n.getTargetRole(),
                n.getTitle(),
                n.getMessage(),
                n.getLinkUrl(),
                n.getChannel(),
                n.getIsRead(),
                n.getReadAt(),
                n.getCreatedAt()
        );
    }
}
