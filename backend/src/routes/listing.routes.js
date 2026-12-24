import { Router } from "express";
import {
  createListing,
  getAllListings,
  getListingById,
  updateListing,
  deleteListing,
  getMyListings,
  getNearbyListings,
} from "../controllers/listing.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// Public routes
router.get("/", getAllListings);
router.get("/nearby", getNearbyListings);

// Protected routes
router.get("/my-listings", verifyJWT, getMyListings);
router.post("/", verifyJWT, createListing);
router.patch("/:id", verifyJWT, updateListing);
router.delete("/:id", verifyJWT, deleteListing);

// Public single listing route — keep after specific routes
router.get("/:id", getListingById);

export default router;
