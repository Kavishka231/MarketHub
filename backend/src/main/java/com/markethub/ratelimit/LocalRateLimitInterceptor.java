package com.markethub.ratelimit;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.markethub.common.ApiErrorResponse;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

@Component
public class LocalRateLimitInterceptor implements HandlerInterceptor {

    private final ObjectMapper objectMapper;
    private final boolean enabled;
    private final Counter rejectedCounter;
    private final ConcurrentHashMap<String, WindowCounter> counters = new ConcurrentHashMap<>();
    private final AtomicLong requests = new AtomicLong();

    public LocalRateLimitInterceptor(
            ObjectMapper objectMapper,
            MeterRegistry meterRegistry,
            @Value("${rate-limit.enabled:true}") boolean enabled) {
        this.objectMapper = objectMapper;
        this.enabled = enabled;
        this.rejectedCounter = Counter.builder("markethub.rate_limit.rejections")
                .description("Requests rejected by local rate limiting")
                .register(meterRegistry);
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws Exception {
        if (!enabled) {
            return true;
        }
        Policy policy = Policy.forRequest(request);
        if (policy == null) {
            return true;
        }

        long now = Instant.now().getEpochSecond();
        long window = now / policy.windowSeconds();
        String key = policy.category() + ':' + digest(identity(request));
        WindowCounter counter = counters.compute(key, (ignored, current) -> {
            if (current == null || current.window() != window) {
                return new WindowCounter(window, new AtomicInteger(1));
            }
            current.count().incrementAndGet();
            return current;
        });

        if ((requests.incrementAndGet() & 1023) == 0) {
            counters.entrySet().removeIf(entry -> entry.getValue().window() < window - 1);
        }
        if (counter.count().get() <= policy.limit()) {
            return true;
        }

        rejectedCounter.increment();
        int retryAfter = (int) (policy.windowSeconds() - (now % policy.windowSeconds()));
        response.setStatus(429);
        response.setHeader("Retry-After", Integer.toString(retryAfter));
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getOutputStream(), new ApiErrorResponse(
                Instant.now(),
                429,
                "Too Many Requests",
                "RATE_LIMIT_EXCEEDED",
                "Too many requests. Please try again later.",
                request.getRequestURI(),
                requestId(request),
                Map.of("retryAfterSeconds", Integer.toString(retryAfter))));
        return false;
    }

    private String identity(HttpServletRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()
                && !"anonymousUser".equals(authentication.getPrincipal())) {
            return "user:" + authentication.getName();
        }
        return "ip:" + request.getRemoteAddr();
    }

    private String requestId(HttpServletRequest request) {
        Object value = request.getAttribute("requestId");
        return value == null ? null : value.toString();
    }

    private String digest(String value) {
        try {
            byte[] bytes = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(bytes);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }

    record WindowCounter(long window, AtomicInteger count) {
    }

    record Policy(String category, int limit, int windowSeconds) {
        static Policy forRequest(HttpServletRequest request) {
            String method = request.getMethod();
            String path = request.getRequestURI();
            if ("POST".equals(method) && path.matches("/api/auth/(login|register)")) {
                return new Policy("auth", 10, 60);
            }
            if ("POST".equals(method) && "/api/orders/checkout".equals(path)) {
                return new Policy("checkout", 5, 60);
            }
            if (("POST".equals(method) || "PUT".equals(method) || "DELETE".equals(method))
                    && path.matches("/api/products/[^/]+/reviews(/me)?")) {
                return new Policy("review", 10, 60);
            }
            if (!"GET".equals(method) && (path.startsWith("/api/admin/") || path.startsWith("/api/vendor/"))) {
                return new Policy(path.startsWith("/api/admin/") ? "admin" : "vendor", 30, 60);
            }
            return null;
        }
    }
}
