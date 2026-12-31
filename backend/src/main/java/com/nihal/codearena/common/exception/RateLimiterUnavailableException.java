package com.nihal.codearena.common.exception;

public class RateLimiterUnavailableException extends RuntimeException {
    public RateLimiterUnavailableException(Throwable cause) {
        super("Request limits are temporarily unavailable. Please try again shortly.", cause);
    }
}
