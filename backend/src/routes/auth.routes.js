import { Router } from "express";
import {
  validate,
  validateRequiredFields
} from "../middlewares/validate.middleware.js";

import {
    googleAuth,
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
} from "../controllers/auth.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
    loginLimiter,
    registerLimiter,
    googleAuthLimiter,
    refreshTokenLimiter,
    passwordChangeLimiter
} from "../middlewares/rateLimit.middleware.js";

const router = Router();

// Public routes
// Public routes
router.post(
  "/register",
  registerLimiter,
  validate(
    validateRequiredFields(["fullname", "email", "password"])
  ),
  registerUser
);

router.post(
  "/login",
  loginLimiter,
  validate(
    validateRequiredFields(["email", "password"])
  ),
  loginUser
);
/////////////////////////////
router.post(
    "/google",
    googleAuthLimiter,
    googleAuth
);


router.post(
    "/refresh-token",
    refreshTokenLimiter,
    refreshAccessToken
);

router.patch(
    "/change-password",
    verifyJWT,
    passwordChangeLimiter,
    changeCurrentPassword
);
// Protected routes
router.post("/logout", verifyJWT, logoutUser);
router.get("/me", verifyJWT, getCurrentUser);

export default router;