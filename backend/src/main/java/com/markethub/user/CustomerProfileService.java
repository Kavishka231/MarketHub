package com.markethub.user;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomerProfileService {
    private final UserRepository users;

    public CustomerProfileService(UserRepository users) {
        this.users = users;
    }

    @Transactional(readOnly = true)
    public CustomerProfileResponse get(String email) {
        return CustomerProfileResponse.from(customer(email));
    }

    @Transactional
    public CustomerProfileResponse update(String email, CustomerProfileRequest request) {
        User customer = customer(email);
        customer.setFirstName(normalize(request.firstName()));
        customer.setLastName(normalize(request.lastName()));
        customer.setPhone(request.phone());
        return CustomerProfileResponse.from(users.saveAndFlush(customer));
    }

    private User customer(String email) {
        User user = users.findByEmail(email).orElseThrow(CustomerProfileAccessDeniedException::new);
        if (user.getRole() != UserRole.CUSTOMER) throw new CustomerProfileAccessDeniedException();
        return user;
    }

    private String normalize(String value) {
        return value.trim().replaceAll("\\s+", " ");
    }
}
