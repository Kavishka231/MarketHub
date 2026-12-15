package com.markethub.user;

import java.time.Instant;

public record CustomerProfileResponse(
        Long id,
        String firstName,
        String lastName,
        String email,
        String phone,
        Instant createdAt,
        Instant updatedAt) {

    static CustomerProfileResponse from(User user) {
        return new CustomerProfileResponse(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getPhone(),
                user.getCreatedAt(),
                user.getUpdatedAt());
    }
}
