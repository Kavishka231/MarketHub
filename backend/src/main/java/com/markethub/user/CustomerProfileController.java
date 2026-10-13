package com.markethub.user;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/customer/profile")
public class CustomerProfileController {
    private final CustomerProfileService service;

    public CustomerProfileController(CustomerProfileService service) {
        this.service = service;
    }

    @GetMapping
    public CustomerProfileResponse get(Authentication authentication) {
        return service.get(authentication.getName());
    }

    @PutMapping
    public CustomerProfileResponse update(
            Authentication authentication,
            @Valid @RequestBody CustomerProfileRequest request) {
        return service.update(authentication.getName(), request);
    }
}
