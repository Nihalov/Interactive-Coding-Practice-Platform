package com.nihal.codearena.common.ratelimit;

import com.nihal.codearena.common.exception.RateLimiterUnavailableException;
import com.nihal.codearena.common.exception.TooManyRequestsException;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.RedisScript;

import java.time.Duration;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SuppressWarnings("unchecked")
class RateLimiterTest {
    @Test
    void productionRejectsProtectedRequestsDuringRedisOutage() {
        var redis = mock(StringRedisTemplate.class);
        when(redis.execute(any(RedisScript.class), anyList(), anyString()))
                .thenThrow(new RedisConnectionFailureException("offline"));
        assertThrows(RateLimiterUnavailableException.class,
                () -> new RateLimiter(redis, false).check("run", "7", 10, Duration.ofMinutes(1)));
    }

    @Test
    void developmentMayStillAllowRequestsDuringRedisOutage() {
        var redis = mock(StringRedisTemplate.class);
        when(redis.execute(any(RedisScript.class), anyList(), anyString()))
                .thenThrow(new RedisConnectionFailureException("offline"));
        assertDoesNotThrow(() -> new RateLimiter(redis, true).check("run", "7", 10, Duration.ofMinutes(1)));
    }

    @Test
    void exceedingTheLimitStillReturnsTheRateLimitError() {
        var redis = mock(StringRedisTemplate.class);
        when(redis.execute(any(RedisScript.class), anyList(), anyString())).thenReturn(List.of(11L, 42L));
        assertThrows(TooManyRequestsException.class,
                () -> new RateLimiter(redis, false).check("run", "7", 10, Duration.ofMinutes(1)));
    }

    @Test
    void productionAlsoRejectsMissingScriptResults() {
        var redis = mock(StringRedisTemplate.class);
        assertThrows(RateLimiterUnavailableException.class,
                () -> new RateLimiter(redis, false).check("run", "7", 10, Duration.ofMinutes(1)));
    }
}
