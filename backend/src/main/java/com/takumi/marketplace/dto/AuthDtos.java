package com.takumi.marketplace.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterCustomerRequest(
            @NotBlank(message = "Full name is required")
            @Size(max = 100, message = "Full name must not exceed 100 characters")
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            @Size(max = 150)
            String email,

            @NotBlank(message = "Phone number is required")
            @Size(min = 10, max = 15, message = "Phone number must be 10 to 15 characters")
            String phone,

            @NotBlank(message = "Password is required")
            @Size(min = 6, max = 100, message = "Password must be at least 6 characters")
            String password,

            String defaultAddress,
            String defaultArea,
            String defaultPostalCode
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record UpdateUserProfileRequest(
            @Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters")
            String fullName,

            @Size(min = 10, max = 15, message = "Phone number must be 10 to 15 characters")
            String phone,

            @Size(max = 500)
            String defaultAddress,

            @Size(max = 150)
            String defaultArea,

            @Size(max = 10)
            String defaultPostalCode
    ) {}

    public record UserProfileResponse(
            Long userId,
            String fullName,
            String email,
            String phone,
            String role,
            Boolean isActive,
            String defaultAddress,
            String defaultArea,
            String defaultPostalCode
    ) {}

    public record AuthResponse(
            String token,
            String tokenType,
            UserProfileResponse user
    ) {}
}
