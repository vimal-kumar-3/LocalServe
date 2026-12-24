package com.takumi.marketplace.dto;

import java.time.OffsetDateTime;

public final class NotificationDtos {

    private NotificationDtos() {}

    public record NotificationResponse(
            Long notificationId,
            String targetRole,
            String title,
            String message,
            String linkUrl,
            String channel,
            Boolean isRead,
            OffsetDateTime readAt,
            OffsetDateTime createdAt
    ) {}
}
