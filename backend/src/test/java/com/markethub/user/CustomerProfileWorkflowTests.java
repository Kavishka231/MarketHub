package com.markethub.user;

import com.markethub.auth.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CustomerProfileWorkflowTests {
    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder encoder;
    @Autowired JwtService jwt;

    @Test
    void customerViewsAndUpdatesSupportedProfileFields() throws Exception {
        User customer = user("profile-customer@example.com", UserRole.CUSTOMER);
        customer.setPhone("0771234567");
        users.saveAndFlush(customer);

        mvc.perform(get("/api/customer/profile").header("Authorization", token(customer)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("profile-customer@example.com"))
                .andExpect(jsonPath("$.firstName").value("Profile"))
                .andExpect(jsonPath("$.phone").value("0771234567"));

        mvc.perform(put("/api/customer/profile").header("Authorization", token(customer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"  Ada  Marie ","lastName":" Customer ","phone":" +94 77 123 4567 "}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Ada Marie"))
                .andExpect(jsonPath("$.lastName").value("Customer"))
                .andExpect(jsonPath("$.phone").value("+94 77 123 4567"))
                .andExpect(jsonPath("$.email").value("profile-customer@example.com"));

        User updated = users.findById(customer.getId()).orElseThrow();
        assertThat(updated.getFirstName()).isEqualTo("Ada Marie");
        assertThat(updated.getEmail()).isEqualTo("profile-customer@example.com");
    }

    @Test
    void profileUpdateValidatesNamesAndPhone() throws Exception {
        User customer = user("profile-validation@example.com", UserRole.CUSTOMER);
        mvc.perform(put("/api/customer/profile").header("Authorization", token(customer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":" ","lastName":"","phone":"invalid"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.firstName").exists())
                .andExpect(jsonPath("$.errors.lastName").exists())
                .andExpect(jsonPath("$.errors.phone").exists());
    }

    @Test
    void profileRequiresAuthenticationAndCustomerRole() throws Exception {
        mvc.perform(get("/api/customer/profile")).andExpect(status().isUnauthorized());
        User vendor = user("profile-vendor@example.com", UserRole.VENDOR);
        mvc.perform(get("/api/customer/profile").header("Authorization", token(vendor)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Customer role is required"));
    }

    private User user(String email, UserRole role) {
        return users.saveAndFlush(new User("Profile", "Tester", email, encoder.encode("Password123"), role));
    }

    private String token(User user) {
        return "Bearer " + jwt.generateToken(user);
    }
}
