import mongoose from "mongoose";
import Listing from "../models/Listing.model.js";
import Order from "../models/order.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const getUserId = (req) => {
  const userId = req.user?._id || req.user?.id;

  if (!userId) {
    throw new ApiError(401, "Please login to continue");
  }

  return userId;
};

// Move a listing into the orders collection and remove it from active listings
const markListingAsSold = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const { listingId } = req.params;

  if (!listingId || !mongoose.Types.ObjectId.isValid(listingId)) {
    throw new ApiError(400, "Valid listing ID is required");
  }

  const listing = await Listing.findById(listingId);

  if (!listing) {
    throw new ApiError(404, "Listing not found");
  }

  if (String(listing.seller) !== String(userId)) {
    throw new ApiError(403, "You are not allowed to mark this listing as sold");
  }

  const existingOrder = await Order.findOne({ listingId: listing._id });

  if (existingOrder) {
    await Listing.findByIdAndDelete(listing._id);
    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { order: existingOrder, listingId: String(listing._id) },
          "Listing already moved to order history"
        )
      );
  }

  const order = await Order.create({
    seller: userId,
    listingId: listing._id,
    title: listing.title,
    company: listing.company || "",
    category: listing.category,
    condition: listing.condition || "",
    intent: listing.intent || "sell",
    price: Number(listing.price ?? 0),
    imageUrl: (Array.isArray(listing.images) && listing.images[0]) || "",
    frameStyle: listing.frameStyle || "",
    location: {
      area: listing.location?.area || "",
      city: listing.location?.city || "",
      lat: Number(listing.location?.lat ?? 0),
      lng: Number(listing.location?.lng ?? 0),
    },
    status: "sold",
    soldAt: new Date(),
  });

  await Listing.findByIdAndDelete(listing._id);

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { order, listingId: String(listing._id) },
        "Listing marked as sold and saved to orders"
      )
    );
});

// Get all sold orders for the logged-in user
const getMyOrders = asyncHandler(async (req, res) => {
  const userId = getUserId(req);

  const orders = await Order.find({ seller: userId }).sort({
    soldAt: -1,
    createdAt: -1,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, orders, "Orders fetched successfully"));
});

export { markListingAsSold, getMyOrders };
