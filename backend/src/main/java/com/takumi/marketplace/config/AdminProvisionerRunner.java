package com.takumi.marketplace.config;

import com.takumi.marketplace.entity.Role;
import com.takumi.marketplace.entity.User;
import com.takumi.marketplace.repository.RoleRepository;
import com.takumi.marketplace.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.Console;
import java.util.Arrays;

/**
 * One-time CLI utility to provision the initial ADMIN user safely.
 * Disabled by default; runs ONLY when --takumi.provision-admin=true is passed.
 */
@Component
@ConditionalOnProperty(name = "takumi.provision-admin", havingValue = "true")
public class AdminProvisionerRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminProvisionerRunner.class);
    private static final String DEFAULT_ADMIN_EMAIL = "ops@takumi.local";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminPhone;

    public AdminProvisionerRunner(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            @Value("${takumi.admin-phone:9000000000}") String adminPhone
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminPhone = adminPhone;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        provisionAdmin(readPasswordSecurely());
    }

    public boolean provisionAdmin(char[] rawPassword) {
        try {
            if (userRepository.existsByEmailIgnoreCase(DEFAULT_ADMIN_EMAIL)) {
                log.info("Admin account already exists for {}. No changes made.", DEFAULT_ADMIN_EMAIL);
                return false;
            }
            if (rawPassword == null || rawPassword.length < 8) {
                throw new IllegalArgumentException("Admin password must be at least 8 characters.");
            }
            if (userRepository.findByPhone(adminPhone).isPresent()) {
                throw new IllegalStateException("Phone number is already assigned to another user: " + adminPhone);
            }

            Role adminRole = roleRepository.findByRoleName("ADMIN")
                    .orElseThrow(() -> new IllegalStateException("ADMIN role not found in database."));

            User admin = new User();
            admin.setRoleEntity(adminRole);
            admin.setRole("ADMIN");
            admin.setFullName("Takumi Operations");
            admin.setEmail(DEFAULT_ADMIN_EMAIL);
            admin.setPhone(adminPhone);
            admin.setPasswordHash(passwordEncoder.encode(new String(rawPassword)));
            admin.setIsActive(Boolean.TRUE);

            userRepository.save(admin);
            log.info("Provisioned active ADMIN account for {}.", DEFAULT_ADMIN_EMAIL);
            return true;
        } finally {
            if (rawPassword != null) {
                Arrays.fill(rawPassword, '\0');
            }
        }
    }

    private char[] readPasswordSecurely() {
        Console console = System.console();
        if (console != null) {
            char[] pw = console.readPassword("Enter password for %s (min 8 chars): ", DEFAULT_ADMIN_EMAIL);
            char[] confirm = console.readPassword("Confirm password for %s: ", DEFAULT_ADMIN_EMAIL);
            if (pw == null || confirm == null || !Arrays.equals(pw, confirm)) {
                if (pw != null) Arrays.fill(pw, '\0');
                if (confirm != null) Arrays.fill(confirm, '\0');
                throw new IllegalArgumentException("Passwords do not match.");
            }
            Arrays.fill(confirm, '\0');
            return pw;
        }
        String envPassword = System.getenv("TAKUMI_ADMIN_PASSWORD");
        if (envPassword != null && !envPassword.isEmpty()) {
            return envPassword.toCharArray();
        }
        throw new IllegalStateException(
                "No interactive console detected. Supply hidden input via TAKUMI_ADMIN_PASSWORD environment variable."
        );
    }
}
