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

const router = Router();

// Public routes
// Public routes
router.post(
  "/register",
  validate(
    validateRequiredFields(["fullname", "email", "password"])
  ),
  registerUser
);

router.post(
  "/login",
  validate(
    validateRequiredFields(["email", "password"])
  ),
  loginUser
);
//router.post("/register", registerUser);
//router.post("/login", loginUser);
router.post("/google", googleAuth);
router.post("/refresh-token", refreshAccessToken);

// Protected routes
router.post("/logout", verifyJWT, logoutUser);
router.get("/me", verifyJWT, getCurrentUser);
router.patch("/change-password", verifyJWT, changeCurrentPassword);

export default router;