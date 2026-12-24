import { Router } from "express";
import {
  googleAuth,
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  ChangeCurrentPassword,
  getCurrentUser,
} from "../controllers/auth.controllers.js";

// Once auth middleware is added, uncomment this import and attach verifyJWT
// to the protected routes below:
// import { verifyJWT } from "../middleware/auth.middleware.js";

const router = Router();

// Public routes
router.post("/google", googleAuth);
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/refresh-token", refreshAccessToken);

// Protected routes (add verifyJWT middleware once created)
router.post("/logout", logoutUser);
router.patch("/change-password", ChangeCurrentPassword);
router.get("/me", getCurrentUser);

export default router;