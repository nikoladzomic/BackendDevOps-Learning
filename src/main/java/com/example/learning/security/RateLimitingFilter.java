package com.example.learning.security;

import com.example.learning.config.ApiConstants;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.BucketConfiguration;
import io.github.bucket4j.Refill;
import io.github.bucket4j.distributed.proxy.ProxyManager;
import io.github.bucket4j.redis.lettuce.cas.LettuceBasedProxyManager;
import io.lettuce.core.RedisClient;
import io.lettuce.core.api.StatefulRedisConnection;
import io.lettuce.core.codec.ByteArrayCodec;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.Set;

@Slf4j
@Component
public class RateLimitingFilter extends OncePerRequestFilter {

    private static final String LOGIN_PATH = ApiConstants.API_V1 + "/auth/login";
    private static final String GOOGLE_PATH = ApiConstants.API_V1 + "/auth/google";

    // Endpointi koji salju mejl: dele jedan limit po IP adresi (stiti dnevnu kvotu SMTP-a)
    private static final Set<String> EMAIL_PATHS = Set.of(
            ApiConstants.API_V1 + "/auth/register",
            ApiConstants.API_V1 + "/auth/resend-verification",
            ApiConstants.API_V1 + "/auth/forgot-password"
    );

    @Value("${app.rate-limit.email.capacity:5}")
    private int emailCapacity = 5;

    private static final String CHAT_PATH = ApiConstants.API_V1 + "/chat";

    @Value("${app.rate-limit.chat.capacity:8}")
    private int chatCapacity = 8;

    @Value("${app.rate-limit.email.period-minutes:60}")
    private int emailPeriodMinutes = 60;

    private final RedisClient redisClient;
    private volatile ProxyManager<byte[]> proxyManager;

    public RateLimitingFilter(RedisClient redisClient) {
        this.redisClient = redisClient;
        // NE konektujemo se ovde
    }

    private ProxyManager<byte[]> getProxyManager() {
        if (proxyManager == null) {
            synchronized (this) {
                if (proxyManager == null) {
                    StatefulRedisConnection<byte[], byte[]> connection =
                            redisClient.connect(ByteArrayCodec.INSTANCE);
                    this.proxyManager = LettuceBasedProxyManager
                            .builderFor(connection)
                            .build();
                }
            }
        }
        return proxyManager;
    }

    private BucketConfiguration createBucketConfiguration(int capacity, Duration period) {
        return BucketConfiguration.builder()
                .addLimit(Bandwidth.classic(capacity, Refill.greedy(capacity, period)))
                .build();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        String uri = request.getRequestURI();

        final String group;
        final String message;
        final BucketConfiguration config;

        if (uri.equals(LOGIN_PATH) || uri.equals(GOOGLE_PATH)) {
            group = "login";
            message = "Too many login attempts. Try again in 1 minute.";
            config = createBucketConfiguration(10, Duration.ofMinutes(1));
        } else if (EMAIL_PATHS.contains(uri) && "POST".equalsIgnoreCase(request.getMethod())) {
            group = "email";
            message = "Too many requests. Please try again later.";
            config = createBucketConfiguration(emailCapacity, Duration.ofMinutes(emailPeriodMinutes));
        } else if (uri.equals(CHAT_PATH) && "POST".equalsIgnoreCase(request.getMethod())) {
            group = "chat";
            message = "Too many messages. Please slow down.";
            config = createBucketConfiguration(chatCapacity, Duration.ofMinutes(1));
        } else {
            filterChain.doFilter(request, response);
            return;
        }

        String ip = request.getRemoteAddr();
        byte[] key = ("rate_limit:" + group + ":" + ip).getBytes();

        var bucket = getProxyManager().builder().build(key, () -> config);

        if (bucket.tryConsume(1)) {
            filterChain.doFilter(request, response);
        } else {
            log.warn("Rate limit exceeded ({}) for IP: {}", group, ip);
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("""
                    {
                        "status": 429,
                        "error": "TOO_MANY_REQUESTS",
                        "message": "%s"
                    }
                    """.formatted(message));
        }
    }
}