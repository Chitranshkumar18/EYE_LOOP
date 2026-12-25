import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import Listing from "../models/Listing.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

// Add listing to saved listings
const saveListing = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { listingId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(listingId)) {
    throw new ApiError(400, "Invalid listing ID");
  }

  const listing = await Listing.findById(listingId);

  if (!listing) {
    throw new ApiError(404, "Listing not found");
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $addToSet: { savedListings: listingId } },
    { new: true }
  ).select("savedListings");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Listing saved successfully"));
});

// Remove listing from saved listings
const removeSavedListing = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { listingId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(listingId)) {
    throw new ApiError(400, "Invalid listing ID");
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $pull: { savedListings: listingId } },
    { new: true }
  ).select("savedListings");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, user, "Listing removed from saved listings")
    );
});

// Get all saved listings (populated with seller details)
const getSavedListings = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate({
      path: "savedListings",
      populate: {
        path: "seller",
        select: "fullname email avatar phone",
      },
    })
    .select("savedListings");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const validSavedListings = (user.savedListings || []).filter(Boolean);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        validSavedListings,
        "Saved listings fetched successfully"
      )
    );
});

// Toggle save / unsave listing
const toggleSavedListing = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { listingId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(listingId)) {
    throw new ApiError(400, "Invalid listing ID");
  }

  const user = await User.findById(userId).select("savedListings");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isSaved = (user.savedListings || []).some(
    (id) => id.toString() === listingId
  );

  if (isSaved) {
    await User.findByIdAndUpdate(userId, {
      $pull: { savedListings: listingId },
    });
  } else {
    // Only require the listing to exist when adding (so users can unsave deleted items)
    const listing = await Listing.findById(listingId).select("_id");
    if (!listing) {
      throw new ApiError(404, "Listing not found");
    }

    await User.findByIdAndUpdate(userId, {
      $addToSet: { savedListings: listingId },
    });
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { listingId, isSaved: !isSaved },
        isSaved
          ? "Listing removed from saved listings"
          : "Listing saved successfully"
      )
    );
});

export {
  saveListing,
  removeSavedListing,
  getSavedListings,
  toggleSavedListing,
};
