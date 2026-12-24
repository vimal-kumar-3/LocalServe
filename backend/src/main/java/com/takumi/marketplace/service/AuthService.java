package com.takumi.marketplace.service;

import com.takumi.marketplace.dto.AuthDtos.*;
import com.takumi.marketplace.entity.Role;
import com.takumi.marketplace.entity.User;
import com.takumi.marketplace.repository.RoleRepository;
import com.takumi.marketplace.repository.UserRepository;
import com.takumi.marketplace.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse registerCustomer(RegisterCustomerRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        String normalizedPhone = request.phone().trim();

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }
        if (userRepository.findByPhone(normalizedPhone).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this phone number already exists.");
        }

        // Public registration is strictly restricted to CUSTOMER; ADMIN registration is never allowed.
        Role customerRole = roleRepository.findByRoleName("CUSTOMER")
                .orElseThrow(() -> new IllegalStateException("CUSTOMER role not initialized in database."));

        User user = new User();
        user.setRoleEntity(customerRole);
        user.setRole("CUSTOMER");
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPhone(normalizedPhone);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setIsActive(Boolean.TRUE);
        user.setDefaultAddress(request.defaultAddress());
        user.setDefaultArea(request.defaultArea());
        user.setDefaultPostalCode(request.defaultPostalCode());

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved);
        return new AuthResponse(token, "Bearer", toProfileResponse(saved));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
            );
        } catch (Exception ex) {
            throw new BadCredentialsException("Invalid email or password.");
        }

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password."));

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", toProfileResponse(user));
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentUser(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Authenticated user not found."));
        return toProfileResponse(user);
    }

    @Transactional
    public UserProfileResponse updateCurrentUser(String email, UpdateUserProfileRequest request) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Authenticated user not found."));

        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        if (request.phone() != null && !request.phone().isBlank()) {
            String nextPhone = request.phone().trim();
            userRepository.findByPhone(nextPhone).ifPresent(existing -> {
                if (!existing.getEmail().equalsIgnoreCase(user.getEmail())) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Phone number is already in use.");
                }
            });
            user.setPhone(nextPhone);
        }
        if (request.defaultAddress() != null) {
            user.setDefaultAddress(request.defaultAddress().trim());
        }
        if (request.defaultArea() != null) {
            user.setDefaultArea(request.defaultArea().trim());
        }
        if (request.defaultPostalCode() != null) {
            user.setDefaultPostalCode(request.defaultPostalCode().trim());
        }

        User saved = userRepository.save(user);
        return toProfileResponse(saved);
    }

    private UserProfileResponse toProfileResponse(User user) {
        return new UserProfileResponse(
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getIsActive(),
                user.getDefaultAddress(),
                user.getDefaultArea(),
                user.getDefaultPostalCode()
        );
    }
}
