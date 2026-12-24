package com.takumi.marketplace;

import com.takumi.marketplace.config.AdminProvisionerRunner;
import com.takumi.marketplace.entity.Role;
import com.takumi.marketplace.entity.User;
import com.takumi.marketplace.repository.RoleRepository;
import com.takumi.marketplace.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AdminProvisionerTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final RoleRepository roleRepository = mock(RoleRepository.class);
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(12);
    private final AdminProvisionerRunner runner =
            new AdminProvisionerRunner(userRepository, roleRepository, passwordEncoder, "9000000000");

    @Test
    void createsActiveAdminWithBCrypt12WhenNotPresent() {
        Role adminRole = new Role();
        adminRole.setRoleName("ADMIN");

        when(userRepository.existsByEmailIgnoreCase("ops@takumi.local")).thenReturn(false);
        when(userRepository.findByPhone("9000000000")).thenReturn(Optional.empty());
        when(roleRepository.findByRoleName("ADMIN")).thenReturn(Optional.of(adminRole));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        boolean created = runner.provisionAdmin("StrongAdmin#2026".toCharArray());

        assertThat(created).isTrue();
        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());

        User saved = captor.getValue();
        assertThat(saved.getEmail()).isEqualTo("ops@takumi.local");
        assertThat(saved.getRole()).isEqualTo("ADMIN");
        assertThat(saved.getRoleEntity()).isSameAs(adminRole);
        assertThat(saved.getIsActive()).isTrue();
        assertThat(saved.getPasswordHash()).startsWith("$2a$12$");
        assertThat(passwordEncoder.matches("StrongAdmin#2026", saved.getPasswordHash())).isTrue();
    }

    @Test
    void skipsWhenAdminEmailAlreadyExistsWithoutOverwriting() {
        when(userRepository.existsByEmailIgnoreCase("ops@takumi.local")).thenReturn(true);

        boolean created = runner.provisionAdmin("StrongAdmin#2026".toCharArray());

        assertThat(created).isFalse();
        verify(userRepository, never()).save(any());
    }

    @Test
    void rejectsShortAdminPassword() {
        when(userRepository.existsByEmailIgnoreCase("ops@takumi.local")).thenReturn(false);

        assertThatThrownBy(() -> runner.provisionAdmin("short".toCharArray()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at least 8 characters");

        verify(userRepository, never()).save(any());
    }
}
