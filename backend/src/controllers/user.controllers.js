import fs from "fs";
import mongoose from "mongoose";
import cloudinary from "cloudinary";
import { User } from "../models/user.model.js";
import Listing from "../models/Listing.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

//1. Get logged-in user's profile
//2. Update logged-in user's profile details
//3. Update logged-in user's profile image
//4. Delete listing items of logged-in user
//5. Get a user's public profile and available listings


// Cloudinary configuration
cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

// Get authenticated user's ID
const getUserId = (req) => {
  const userId = req.user?._id || req.user?.id;

  if (!userId) {
    throw new ApiError(401, "Please login to continue");
  }

  return userId;
};

// Upload profile image via multer file, base64 data URI, or direct URL
const uploadProfileImage = async (file, imageInput) => {
  if (file) {
    try {
      if (file.path) {
        const uploaded = await cloudinary.v2.uploader.upload(file.path, {
          folder: "eye-loop/users",
          resource_type: "image",
        });

        return uploaded.secure_url;
      }

      if (file.buffer) {
        const mimeType = file.mimetype || "image/png";
        const base64Image = `data:${mimeType};base64,${file.buffer.toString("base64")}`;
        const uploaded = await cloudinary.v2.uploader.upload(base64Image, {
          folder: "eye-loop/users",
          resource_type: "image",
        });

        return uploaded.secure_url;
      }
    } finally {
      if (file.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    }
  }

  if (typeof imageInput === "string" && imageInput.trim()) {
    const trimmedImage = imageInput.trim();

    if (
      trimmedImage.startsWith("http://") ||
      trimmedImage.startsWith("https://")
    ) {
      return trimmedImage;
    }

    if (trimmedImage.startsWith("data:image")) {
      const uploaded = await cloudinary.v2.uploader.upload(trimmedImage, {
        folder: "eye-loop/users",
        resource_type: "image",
      });

      return uploaded.secure_url;
    }

    throw new ApiError(400, "Invalid image format");
  }

  throw new ApiError(400, "Profile image is required");
};

// 1. Get logged-in user's profile
const getUserProfile = asyncHandler(async (req, res) => {
  const userId = getUserId(req);

  const user = await User.findById(userId).select(
    "-Password -password -refreshToken"
  );

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, user, "User profile fetched successfully"));
});

// 2. Update logged-in user's profile details
const updateUserProfile = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const body = req.body || {};

  const rawFullName =
    body.FullName ?? body.fullName ?? body.fullname ?? body.name;
  const rawEmail = body.Email ?? body.email;
  const rawPhone = body.Phone ?? body.phone;

  const updateData = {};

  if (rawFullName !== undefined) {
    if (typeof rawFullName !== "string" || rawFullName.trim().length < 2) {
      throw new ApiError(400, "Full name must be at least 2 characters long");
    }
    updateData.FullName = rawFullName.trim();
  }

  if (rawEmail !== undefined) {
    const normalizedEmail =
      typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      throw new ApiError(400, "Please enter a valid email address");
    }

    const existingEmail = await User.findOne({
      Email: normalizedEmail,
      _id: { $ne: userId },
    });

    if (existingEmail) {
      throw new ApiError(409, "Email is already in use");
    }

    updateData.Email = normalizedEmail;
  }

  if (rawPhone !== undefined) {
    const normalizedPhone = String(rawPhone).trim();

    if (!/^\d{10}$/.test(normalizedPhone)) {
      throw new ApiError(400, "Phone number must be exactly 10 digits");
    }

    const numericPhone = Number(normalizedPhone);

    const existingPhone = await User.findOne({
      Phone: numericPhone,
      _id: { $ne: userId },
    });

    if (existingPhone) {
      throw new ApiError(409, "Phone number is already in use");
    }

    updateData.Phone = numericPhone;
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(
      400,
      "Please provide at least one field (FullName, Email, or Phone) to update"
    );
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: updateData },
    {
      new: true,
      runValidators: true,
    }
  ).select("-Password -password -refreshToken");

  if (!updatedUser) {
    throw new ApiError(404, "User not found");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedUser, "User profile updated successfully")
    );
});

// 3. Update logged-in user's profile image
const updateProfileImage = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const body = req.body || {};
  const imageInput =
    body.profileImage ?? body.avatar ?? body.imageUrl ?? body.image;

  const imageUrl = await uploadProfileImage(req.file, imageInput);

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: { profileImage: imageUrl } },
    {
      new: true,
      runValidators: true,
      strict: false,
    }
  ).select("-Password -password -refreshToken");

  if (!updatedUser) {
    throw new ApiError(404, "User not found");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedUser, "Profile image updated successfully")
    );
});

// 4. Delete logged-in user's account

// const deleteUserAccount = asyncHandler(async (req, res) => {
//   const userId = getUserId(req);

//   const user = await User.findById(userId);

//   if (!user) {
//     throw new ApiError(404, "User not found");
//   }

//   await Listing.deleteMany({ seller: userId });
//   await User.findByIdAndDelete(userId);

//   return res
//     .status(200)
//     .clearCookie("accessToken", cookieOptions)
//     .clearCookie("refreshToken", cookieOptions)
//     .json(new ApiResponse(200, {}, "User account deleted successfully"));
// });

// 4. delete listing items of logged in user
const deleteUserListings = asyncHandler(async (req, res) => {
    const userId = getUserId(req);

    await Listing.deleteMany({ seller: userId });

    return res.status(200).json(
        new ApiResponse(200, {}, "All your listings deleted successfully")
    );
});

// 5. Get a user's public profile and available listings
const getUserPublicProfile = asyncHandler(async (req, res) => {
  const userId = req.params.id || req.params.userId;

  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user ID");
  }

  const user = await User.findById(userId).select(
    "FullName profileImage createdAt"
  );

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const listings = await Listing.find({
    seller: userId,
    status: "available",
  }).sort({ createdAt: -1 });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { user, listings },
        "Public profile fetched successfully"
      )
    );
});

export {
  getUserProfile,
  updateUserProfile,
  updateProfileImage,
  getUserPublicProfile,
  deleteUserListings
};
