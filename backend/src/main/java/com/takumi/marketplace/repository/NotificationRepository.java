package com.takumi.marketplace.repository;

import com.takumi.marketplace.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUserUserIdAndIsReadFalseOrderByCreatedAtDesc(Long userId);

    @Query("SELECT n FROM Notification n WHERE n.user.userId = :userId OR (n.user IS NULL AND n.targetRole = :role) ORDER BY n.createdAt DESC")
    List<Notification> findForUserOrRole(@Param("userId") Long userId, @Param("role") String role);
}
