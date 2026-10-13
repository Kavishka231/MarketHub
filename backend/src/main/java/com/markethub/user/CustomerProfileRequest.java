package com.markethub.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CustomerProfileRequest(
        @NotBlank(message = "First name is required")
        @Size(max = 100, message = "First name must contain at most 100 characters")
        String firstName,

        @NotBlank(message = "Last name is required")
        @Size(max = 100, message = "Last name must contain at most 100 characters")
        String lastName,

        @Size(max = 30, message = "Phone must contain at most 30 characters")
        @Pattern(
                regexp = "^\\+?[0-9][0-9 ()-]{6,19}$",
                message = "Phone number must be valid")
        String phone) {

    public CustomerProfileRequest {
        firstName = trim(firstName);
        lastName = trim(lastName);
        phone = trimToNull(phone);
    }

    private static String trim(String value) {
        return value == null ? null : value.trim();
    }

    private static String trimToNull(String value) {
        String trimmed = trim(value);
        return trimmed == null || trimmed.isEmpty() ? null : trimmed;
    }
}
