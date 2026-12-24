package com.takumi.marketplace;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.takumi.marketplace.config.SecurityConfig;
import com.takumi.marketplace.controller.AuthController;
import com.takumi.marketplace.controller.GlobalExceptionHandler;
import com.takumi.marketplace.dto.AuthDtos.LoginRequest;
import com.takumi.marketplace.dto.AuthDtos.RegisterCustomerRequest;
import com.takumi.marketplace.dto.AuthDtos.UpdateUserProfileRequest;
import com.takumi.marketplace.entity.Role;
import com.takumi.marketplace.entity.User;
import com.takumi.marketplace.repository.RoleRepository;
import com.takumi.marketplace.repository.UserRepository;
import com.takumi.marketplace.security.CustomUserDetailsService;
import com.takumi.marketplace.security.JwtAuthenticationFilter;
import com.takumi.marketplace.security.JwtService;
import com.takumi.marketplace.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AuthController.class)
@TestPropertySource(properties = "app.jwt.secret=test-only-ephemeral-jwt-secret-key-32-chars-min")
@Import({
    SecurityConfig.class,
    AuthService.class,
    JwtService.class,
    JwtAuthenticationFilter.class,
    CustomUserDetailsService.class,
    GlobalExceptionHandler.class
})
class AuthSecurityTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;

    @MockitoBean private UserRepository userRepository;
    @MockitoBean private RoleRepository roleRepository;

    @Test
    void registerCustomerAssignsCustomerRoleAndReturnsJwt() throws Exception {
        Role customerRole = new Role();
        customerRole.setRoleName("CUSTOMER");

        when(userRepository.existsByEmailIgnoreCase("ananya@example.com")).thenReturn(false);
        when(userRepository.findByPhone("9845167230")).thenReturn(Optional.empty());
        when(roleRepository.findByRoleName("CUSTOMER")).thenReturn(Optional.of(customerRole));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        RegisterCustomerRequest req = new RegisterCustomerRequest(
                "Ananya Nair",
                "ananya@example.com",
                "9845167230",
                "StrongPass123",
                "No. 14, 2nd Cross",
                "Indiranagar",
                "560038"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.user.email").value("ananya@example.com"));
    }

    @Test
    void loginWithValidCredentialsReturnsJwtAndMeEndpointSucceeds() throws Exception {
        User user = new User();
        user.setFullName("Raghav Kulkarni");
        user.setEmail("raghav@example.com");
        user.setPhone("9845022190");
        user.setRole("PROFESSIONAL");
        user.setIsActive(true);
        user.setPasswordHash(passwordEncoder.encode("WorkerPass99"));

        when(userRepository.findByEmailIgnoreCase("raghav@example.com")).thenReturn(Optional.of(user));

        LoginRequest loginReq = new LoginRequest("raghav@example.com", "WorkerPass99");
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("PROFESSIONAL"));

        String token = jwtService.generateToken(user);
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("raghav@example.com"))
                .andExpect(jsonPath("$.role").value("PROFESSIONAL"));
    }

    @Test
    void unauthenticatedMeReturns401AndCustomerCannotAccessAdminEndpoint() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        User customer = new User();
        customer.setFullName("Customer One");
        customer.setEmail("cust@example.com");
        customer.setPhone("9900011122");
        customer.setRole("CUSTOMER");
        customer.setIsActive(true);
        customer.setPasswordHash(passwordEncoder.encode("CustomerPass1"));

        when(userRepository.findByEmailIgnoreCase("cust@example.com")).thenReturn(Optional.of(customer));
        String customerToken = jwtService.generateToken(customer);

        mockMvc.perform(get("/api/admin/audit-logs")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void updateMeUpdatesAuthenticatedUserProfileAndRejectsUnauthenticated() throws Exception {
        UpdateUserProfileRequest updateReq = new UpdateUserProfileRequest(
                "Ananya Updated", "9845167230", "New Address 42", "Koramangala", "560034"
        );

        mockMvc.perform(put("/api/auth/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isUnauthorized());

        User customer = new User();
        customer.setFullName("Ananya Nair");
        customer.setEmail("ananya@example.com");
        customer.setPhone("9845167230");
        customer.setRole("CUSTOMER");
        customer.setIsActive(true);
        customer.setPasswordHash(passwordEncoder.encode("CustomerPass1"));

        when(userRepository.findByEmailIgnoreCase("ananya@example.com")).thenReturn(Optional.of(customer));
        when(userRepository.findByPhone("9845167230")).thenReturn(Optional.of(customer));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        String token = jwtService.generateToken(customer);
        mockMvc.perform(put("/api/auth/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Ananya Updated"))
                .andExpect(jsonPath("$.defaultArea").value("Koramangala"));
    }
}
