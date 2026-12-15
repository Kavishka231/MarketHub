package com.markethub.user;

public class CustomerProfileAccessDeniedException extends RuntimeException {
    public CustomerProfileAccessDeniedException() {
        super("Customer role is required");
    }
}
