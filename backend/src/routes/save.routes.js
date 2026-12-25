import { Router } from "express";
import {
  saveListing,
  removeSavedListing,
  getSavedListings,
  toggleSavedListing,
} from "../controllers/save.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT);

router.get("/", getSavedListings);
router.post("/:listingId", saveListing);
router.delete("/:listingId", removeSavedListing);
router.patch("/:listingId/toggle", toggleSavedListing);

export default router;
