import fs from "fs";
import mongoose from "mongoose";
import cloudinary from "cloudinary";
import { User } from "../models/user.model.js";
import Listing from "../models/Listing.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { fileTypeFromBuffer } from "file-type";

// 1. Get logged-in user's profile
// 2. Update logged-in user's profile details
// 3. Update or remove logged-in user's profile image (avatar)
// 4. Delete all listing items of logged-in user
// 5. Get a user's public profile and available listings

// Configure Cloudinary lazily (after dotenv.config() has loaded env vars)
const configureCloudinary = () => {
  cloudinary.v2.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
    api_key: process.env.CLOUDINARY_API_KEY?.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET?.trim(),
  });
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
// const uploadProfileImage = async (file, imageInput) => {
//   if (file) {
//     configureCloudinary();
//     try {
//       if (file.path) {
//         const uploaded = await cloudinary.v2.uploader.upload(file.path, {
//           folder: "eye-loop/users",
//           resource_type: "image",
//         });

//         return uploaded.secure_url;
//       }

//       if (file.buffer) {
//         const mimeType = file.mimetype || "image/png";
//         const base64Image = `data:${mimeType};base64,${file.buffer.toString("base64")}`;
//         const uploaded = await cloudinary.v2.uploader.upload(base64Image, {
//           folder: "eye-loop/users",
//           resource_type: "image",
//         });

//         return uploaded.secure_url;
//       }
//     } finally {
//       if (file.path && fs.existsSync(file.path)) {
//         fs.unlinkSync(file.path);
//       }
//     }
//   }

//   if (typeof imageInput === "string" && imageInput.trim()) {
//     const trimmedImage = imageInput.trim();

//     if (
//       trimmedImage.startsWith("http://") ||
//       trimmedImage.startsWith("https://")
//     ) {
//       return trimmedImage;
//     }

//     if (trimmedImage.startsWith("data:image")) {
//       configureCloudinary();
//       const uploaded = await cloudinary.v2.uploader.upload(trimmedImage, {
//         folder: "eye-loop/users",
//         resource_type: "image",
//       });

//       return uploaded.secure_url;
//     }

//     throw new ApiError(400, "Invalid image format");
//   }

//   throw new ApiError(400, "Profile image is required");
// };




const uploadProfileImage = async (file, imageInput) => {
  configureCloudinary();

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
  ];

  let imageBuffer;
  let mimeType;

  // Method 1: Multer file upload
  if (file) {
    if (file.buffer) {
      imageBuffer = file.buffer;
    } else {
      throw new ApiError(
        400,
        "Invalid uploaded image"
      );
    }

    // const detectedType = await fileTypeFromBuffer(imageBuffer);

    // if (!detectedType || !allowedTypes.includes(detectedType.mime)) {
    //   throw new ApiError(
    //     400,
    //     "Only JPEG, PNG, WEBP and AVIF images are allowed"
    //   );
    // }
    const declaredMime = file.mimetype;
    
    const detectedType = await fileTypeFromBuffer(imageBuffer);

        if (
            !detectedType ||
            !allowedTypes.includes(detectedType.mime) ||
            detectedType.mime !== declaredMime
          ) {
              throw new ApiError(
              400,
              "Only valid JPEG, PNG, WEBP and AVIF images are allowed"
             );
        }

    mimeType = detectedType.mime;
  }

  // Method 2: Base64 JSON upload
  else if (
    typeof imageInput === "string" &&
    imageInput.trim()
  ) {
    const trimmedImage = imageInput.trim();

    // Preserve existing remote image URLs
    if (
      trimmedImage.startsWith("http://") ||
      trimmedImage.startsWith("https://")
    ) {
      return trimmedImage;
    }

    const match = trimmedImage.match(
      /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/
    );

    if (!match) {
      throw new ApiError(400, "Invalid image format");
    }

    const declaredMime = match[1];
    imageBuffer = Buffer.from(match[2], "base64");

    if (imageBuffer.length > 5 * 1024 * 1024) {
      throw new ApiError(400, "Image size must be below 5 MB");
    }

    const detectedType = await fileTypeFromBuffer(imageBuffer);

    if (
      !detectedType ||
      !allowedTypes.includes(detectedType.mime) ||
      detectedType.mime !== declaredMime
    ) {
      throw new ApiError(
        400,
        "Only valid JPEG, PNG, WEBP and AVIF images are allowed"
      );
    }

    mimeType = detectedType.mime;
  } else {
    throw new ApiError(400, "Profile image is required");
  }

  // Upload validated image to Cloudinary
  const base64Image = `data:${mimeType};base64,${imageBuffer.toString("base64")}`;

  const uploaded = await cloudinary.v2.uploader.upload(
    base64Image,
    {
      folder: "eye-loop/users",
      resource_type: "image",
      format: mimeType.split("/")[1],
    }
  );

  return uploaded.secure_url;
};




// 1. Get logged-in user's profile
const getUserProfile = asyncHandler(async (req, res) => {
  const userId = getUserId(req);

  const user = await User.findById(userId).select("-password -refreshToken");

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
    body.fullname ?? body.fullName ?? body.FullName ?? body.name;
  const rawEmail = body.email ?? body.Email;
  const rawPhone = body.phone ?? body.Phone;

  const updateData = {};

  if (rawFullName !== undefined) {
    if (typeof rawFullName !== "string" || rawFullName.trim().length < 2) {
      throw new ApiError(400, "Full name must be at least 2 characters long");
    }
    updateData.fullname = rawFullName.trim();
  }

  if (rawEmail !== undefined) {
    const normalizedEmail =
      typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      throw new ApiError(400, "Please enter a valid email address");
    }

    const existingEmail = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: userId },
    });

    if (existingEmail) {
      throw new ApiError(409, "Email is already in use");
    }

    updateData.email = normalizedEmail;
  }

  if (rawPhone !== undefined) {
    const normalizedPhone =
      rawPhone === null ? "" : String(rawPhone).trim();

    if (!normalizedPhone) {
      updateData.phone = null;
    } else if (!/^\d{10}$/.test(normalizedPhone)) {
      throw new ApiError(400, "Phone number must be exactly 10 digits");
    } else {
      updateData.phone = normalizedPhone;
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(
      400,
      "Please provide at least one field (fullname, email, or phone) to update"
    );
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: updateData },
    {
      new: true,
      runValidators: true,
    }
  ).select("-password -refreshToken");

  if (!updatedUser) {
    throw new ApiError(404, "User not found");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedUser, "User profile updated successfully")
    );
});

// 3. Update or remove logged-in user's profile image (avatar)
const updateProfileImage = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const body = req.body || {};
  const imageInput =
    body.avatar ?? body.profileImage ?? body.avatarUrl ?? body.imageUrl ?? body.image;

  // Allow explicitly removing the profile image by sending null or empty string
  const shouldRemove = !req.file && (imageInput === null || imageInput === "");
  const avatarUrl = shouldRemove
    ? ""
    : await uploadProfileImage(req.file, imageInput);

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: { avatar: avatarUrl } },
    {
      new: true,
      runValidators: true,
    }
  ).select("-password -refreshToken");

  if (!updatedUser) {
    throw new ApiError(404, "User not found");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        updatedUser,
        shouldRemove
          ? "Profile image removed successfully"
          : "Profile image updated successfully"
      )
    );
});

// 4. Delete all listing items of logged-in user
const deleteUserListings = asyncHandler(async (req, res) => {
  const userId = getUserId(req);

  await Listing.deleteMany({ seller: userId });

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "All your listings deleted successfully"));
});

// 5. Get a user's public profile and available listings
const getUserPublicProfile = asyncHandler(async (req, res) => {
  const userId = req.params.id || req.params.userId;

  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user ID");
  }

  const user = await User.findById(userId).select("fullname avatar createdAt");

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
  deleteUserListings,
};
