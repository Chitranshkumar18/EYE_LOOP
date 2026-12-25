import { Router } from "express";
import {
  markListingAsSold,
  getMyOrders,
} from "../controllers/order.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT);

router.get("/", getMyOrders);
router.post("/mark-sold/:listingId", markListingAsSold);

export default router;
