import { Router } from "express";
import {
  getUserProfile,
  updateUserProfile,
  updateProfileImage,
  getUserPublicProfile,
  deleteUserListings,
} from "../controllers/user.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { uploadSingleImage } from "../middlewares/upload.middleware.js";

const router = Router();

// Protected user routes
router.get("/me", verifyJWT, getUserProfile);
router.patch("/me", verifyJWT, updateUserProfile);
//router.patch("/avatar", verifyJWT, updateProfileImage);
router.patch(
  "/avatar",
  verifyJWT,
  uploadSingleImage,
  updateProfileImage
);
router.delete("/listings", verifyJWT, deleteUserListings);

// Public profile route — keep after specific routes
router.get("/:id", getUserPublicProfile);

export default router;
