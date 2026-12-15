package com.markethub.user;

import com.markethub.common.ApiErrorResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class CustomerProfileExceptionHandler {
    @ExceptionHandler(CustomerProfileAccessDeniedException.class)
    ResponseEntity<ApiErrorResponse> forbidden(CustomerProfileAccessDeniedException exception) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new ApiErrorResponse(HttpStatus.FORBIDDEN.value(), exception.getMessage(), null));
    }
}
