package com.markethub.platform;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.markethub.ratelimit.LocalRateLimitInterceptor;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.assertj.core.api.Assertions.assertThat;

class LocalRateLimitTests {

    private final LocalRateLimitInterceptor interceptor = new LocalRateLimitInterceptor(
            new ObjectMapper().findAndRegisterModules(), new SimpleMeterRegistry(), true);

    @AfterEach
    void clearAuthentication() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void allowsRequestsBelowLimitAndRejectsExceededAuthRequests() throws Exception {
        MockHttpServletRequest request = request("POST", "/api/auth/login", "192.0.2.10");
        for (int attempt = 0; attempt < 10; attempt++) {
            assertThat(interceptor.preHandle(request, new MockHttpServletResponse(), new Object())).isTrue();
        }
        MockHttpServletResponse rejected = new MockHttpServletResponse();
        assertThat(interceptor.preHandle(request, rejected, new Object())).isFalse();
        assertThat(rejected.getStatus()).isEqualTo(429);
        assertThat(rejected.getHeader("Retry-After")).isNotBlank();
        assertThat(rejected.getContentAsString()).contains("RATE_LIMIT_EXCEEDED");
    }

    @Test
    void authenticatedMutationUsesAccountIdentityWithoutExposingIt() throws Exception {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("customer@example.com", null, java.util.List.of()));
        for (int attempt = 0; attempt < 5; attempt++) {
            assertThat(interceptor.preHandle(request("POST", "/api/orders/checkout", "192.0.2.10"),
                    new MockHttpServletResponse(), new Object())).isTrue();
        }
        MockHttpServletResponse response = new MockHttpServletResponse();
        assertThat(interceptor.preHandle(request("POST", "/api/orders/checkout", "192.0.2.11"),
                response, new Object())).isFalse();
        assertThat(response.getContentAsString()).doesNotContain("customer@example.com");
    }

    @Test
    void ignoresUntrustedForwardedForHeader() throws Exception {
        for (int attempt = 0; attempt < 10; attempt++) {
            MockHttpServletRequest request = request("POST", "/api/auth/register", "192.0.2.20");
            request.addHeader("X-Forwarded-For", "198.51.100." + attempt);
            assertThat(interceptor.preHandle(request, new MockHttpServletResponse(), new Object())).isTrue();
        }
        MockHttpServletRequest request = request("POST", "/api/auth/register", "192.0.2.20");
        request.addHeader("X-Forwarded-For", "203.0.113.99");
        MockHttpServletResponse response = new MockHttpServletResponse();
        assertThat(interceptor.preHandle(request, response, new Object())).isFalse();
        assertThat(response.getStatus()).isEqualTo(429);
    }

    private MockHttpServletRequest request(String method, String path, String address) {
        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        request.setRemoteAddr(address);
        request.setAttribute("requestId", "rate-test-request");
        return request;
    }
}
