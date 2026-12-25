
import { rateLimit } from "express-rate-limit";



// EYE LOOP security limits
// Login  -->>  15 minutes (10 attempts)

// Registration  -->>  1 hour (5 attempts)

// Google login  -->>  15 minutes (10 attempts)

// Refresh token -->>  15 minutes (30 requests)

// Change password -->>  15 minutes (5 failed attempts)

// All APIs -->>  1 minute (300 requests)

// General API protection
export const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    limit: 300,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    statusCode: 429,

    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

// Login protection
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,

    skipSuccessfulRequests: true,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    statusCode: 429,

    message: {
        success: false,
        message: "Too many login attempts. Please try again after 15 minutes."
    }
});

// Registration protection
export const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    statusCode: 429,

    message: {
        success: false,
        message: "Too many registration attempts. Please try again later."
    }
});

// Google authentication protection
export const googleAuthLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    statusCode: 429,

    message: {
        success: false,
        message: "Too many authentication attempts. Please try again later."
    }
});

// Refresh token protection
export const refreshTokenLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    statusCode: 429,

    message: {
        success: false,
        message: "Too many refresh requests. Please try again later."
    }
});

// Password change protection
export const passwordChangeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,

    skipSuccessfulRequests: true,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    statusCode: 429,

    message: {
        success: false,
        message: "Too many password change attempts. Please try again later."
    }
});
