import Listing from "../models/Listing.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import cloudinary from "cloudinary";
import { fileTypeFromBuffer } from "file-type";



// 1. Create a new listing
// 2. Get all available listings with filters and pagination
// 3. Get a single listing by ID
// 4. Update listing
// 5. Delete listing
// 6. Get listings created by logged-in user
// 7. Get nearby listings


// Configure Cloudinary lazily (after dotenv.config() has loaded env vars)
const configureCloudinary = () => {
  cloudinary.v2.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
    api_key: process.env.CLOUDINARY_API_KEY?.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET?.trim(),
  });
};

const MIN_LISTING_IMAGES = 1;
const MAX_LISTING_IMAGES = 5;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB per image
const MAX_TOTAL_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB total

// Upload image to Cloudinary
// const uploadImage = async (image) => {
//   if (!image) {
//     throw new ApiError(400, "Listing image is required");
//   }

//   // If image is already a URL, use it directly
//   if (image.startsWith("http://") || image.startsWith("https://")) {
//     return image;
//   }

//   // Upload base64 image
//   if (image.startsWith("data:image")) {
//     configureCloudinary();
//     const uploadedImage = await cloudinary.v2.uploader.upload(image, {
//       folder: "eye-loop/listings",
//       resource_type: "image",
//     });

//     return uploadedImage.secure_url;
//   }

//   throw new ApiError(400, "Invalid image format");
// };




// Upload and validate listing image
const uploadImage = async (image) => {
  if (!image || typeof image !== "string") {
    throw new ApiError(400, "Listing image is required");
  }

  // Preserve existing remote image URLs
  if (
    image.startsWith("http://") ||
    image.startsWith("https://")
  ) {
    return image;
  }

  // Validate Base64 image format
  const match = image.match(
    /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/
  );

  if (!match) {
    throw new ApiError(400, "Invalid image format");
  }

  const declaredMime = match[1];
  const imageBuffer = Buffer.from(match[2], "base64");

  // Maximum 5 MB per image
  if (imageBuffer.length > MAX_IMAGE_SIZE) {
    throw new ApiError(400, "Each image must be below 5 MB");
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
  ];

  // Verify actual file content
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

  // Upload validated image to Cloudinary
  configureCloudinary();

  const uploadedImage = await cloudinary.v2.uploader.upload(
    `data:${detectedType.mime};base64,${imageBuffer.toString("base64")}`,
    {
      folder: "eye-loop/listings",
      resource_type: "image",
    }
  );

  return uploadedImage.secure_url;
};





// Convert frontend condition values into model enum values
const formatCondition = (condition) => {
  const conditions = {
    "New": "new",
    "Like New": "like-new",
    "Gently Used": "good",
    "Good": "good",
    "Fair": "fair",
  };

  return conditions[condition] || condition?.toLowerCase();
};

// Get authenticated user's ID
const getUserId = (req) => {
  const userId = req.user?._id || req.user?.id;

  if (!userId) {
    throw new ApiError(401, "Please login to continue");
  }

  return userId;
};

// Prepare and validate listing data
const prepareListingData = async (body, isUpdate = false, existingCategory) => {
const {
  title,
  company,
  description,
  category,
  condition,
  price,
  intent,
  intents,
  imageUrl,
  images,
  prescription,
  location,
  frameStyle,
  saleType,
  status,
} = body;

  

  const data = {};

  if (!isUpdate || title !== undefined) {
    if (!title?.trim()) {
      throw new ApiError(400, "Listing title is required");
    }
    data.title = title.trim();
  }

  if (company !== undefined) {
    data.company = company.trim();
  }

  if (frameStyle !== undefined) {
  data.frameStyle = frameStyle;
}

if (saleType !== undefined && category !== "fashion") {
  data.saleType = saleType;
}

  if (!isUpdate || description !== undefined) {
    if (!description?.trim()) {
      throw new ApiError(400, "Description is required");
    }
    data.description = description.trim();
  }

  if (!isUpdate || category !== undefined) {
    if (!["prescription", "fashion"].includes(category)) {
      throw new ApiError(400, "Invalid glasses category");
    }
    data.category = category;
  }

  if (condition !== undefined) {
    data.condition = formatCondition(condition);
  }

  if (isUpdate && status !== undefined) {
    if (!["available", "reserved", "sold", "exchanged", "donated"].includes(status)) {
      throw new ApiError(400, "Invalid listing status");
    }
    data.status = status;
  }

  if (price !== undefined) {
    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      throw new ApiError(400, "Please enter a valid price");
    }

    data.price = numericPrice;
  }

  // Frontend sends intents as an array.
  // Current Listing model supports only one intent.
  // if (intents !== undefined || intent !== undefined) {
  //   const selectedIntent =
  //     Array.isArray(intents) && intents.length > 0
  //       ? intents.includes("sell")
  //         ? "sell"
  //         : intents.includes("exchange")
  //           ? "exchange"
  //           : intents[0]
  //       : intent;

  //   if (!["sell", "exchange", "donate"].includes(selectedIntent)) {
  //     throw new ApiError(400, "Invalid listing intent");
  //   }

  //   data.intent = selectedIntent;
  // }


if (intents !== undefined || intent !== undefined) {
  const selectedIntents =
    Array.isArray(intents) && intents.length
      ? [...new Set(intents)]
      : [intent];

  if (
    selectedIntents.some(
      (value) => !["sell", "exchange", "donate"].includes(value)
    )
  ) {
    throw new ApiError(400, "Invalid listing intent");
  }

  data.intents = selectedIntents;
  data.intent = selectedIntents[0];
}


  // Frontend sends images array (1-5 photos); keep imageUrl fallback for compatibility.
  if (images !== undefined || imageUrl !== undefined) {
    const rawImages = Array.isArray(images)
      ? images.filter((img) => typeof img === "string" && img.trim())
      : imageUrl && typeof imageUrl === "string" && imageUrl.trim()
        ? [imageUrl]
        : [];

    if (rawImages.length < MIN_LISTING_IMAGES) {
      throw new ApiError(400, "Please upload at least 1 listing image");
    }

    if (rawImages.length > MAX_LISTING_IMAGES) {
      throw new ApiError(
        400,
        `You can upload a maximum of ${MAX_LISTING_IMAGES} listing images`
      );
    }


    
    // Validate combined Base64 image size (remote URLs are excluded)
    let totalImageSize = 0;

    for (const image of rawImages) {
      if (image.startsWith("data:")) {
        const match = image.match(
          /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/
        );

        if (!match) {
          throw new ApiError(400, "Invalid image format");
        }

        const imageSize = Buffer.from(match[2], "base64").length;

        if (imageSize > MAX_IMAGE_SIZE) {
          throw new ApiError(400, "Each image must not exceed 5 MB");
        }

        totalImageSize += imageSize;
      }
    }

    if (totalImageSize > MAX_TOTAL_IMAGE_SIZE) {
      throw new ApiError(400, "Total image size must not exceed 10 MB");
    }




    data.images = await Promise.all(
      rawImages.map((img) => uploadImage(img.trim()))
    );
  } else if (!isUpdate) {
    throw new ApiError(400, "At least 1 listing image is required");
  }

  if (location !== undefined) {
    if (
      !location.area ||
      !location.city ||
      !Number.isFinite(Number(location.lat)) ||
      !Number.isFinite(Number(location.lng))
    ) {
      throw new ApiError(400, "Valid live location is required");
    }

    data.location = {
      area: location.area,
      city: location.city,
      lat: Number(location.lat),
      lng: Number(location.lng),
    };
  } else if (!isUpdate) {
    throw new ApiError(400, "Live location is required");
  }

const finalCategory = data.category || existingCategory;

  if (prescription !== undefined) {
    if (finalCategory === "fashion") {
      throw new ApiError(
        400,
        "Fashion glasses cannot contain prescription details"
      );
    }

    data.prescription = {
      rightSph: Number(prescription.rightSph),
      leftSph: Number(prescription.leftSph),
      rightCyl: Number(prescription.rightCyl ?? 0),
      leftCyl: Number(prescription.leftCyl ?? 0),

      // Current model supports only one axis value.
      // axis: Number(prescription.rightAxis ?? prescription.axis ?? 0),
      rightAxis: Number(prescription.rightAxis ?? 0),
      leftAxis: Number(prescription.leftAxis ?? 0),

      pd: Number(prescription.pd),
    };
  }

  if (finalCategory === "fashion") {
    data.prescription = undefined;
  }

  return data;
};

// 1. Create a new listing
const createListing = asyncHandler(async (req, res) => {
  const userId = getUserId(req);

  const listingData = await prepareListingData(req.body);

  if (
    listingData.category === "prescription" &&
    !listingData.prescription
  ) {
    throw new ApiError(
      400,
      "Prescription details are required for prescription glasses"
    );
  }

  const listing = await Listing.create({
    ...listingData,
    seller: userId,
  });

  const createdListing = await Listing.findById(listing._id).populate(
    "seller",
   "fullname email avatar phone"
  );

  return res.status(201).json(
    new ApiResponse(201, createdListing, "Listing created successfully")
  );
});

// 2. Get all available listings with filters and pagination
const getAllListings = asyncHandler(async (req, res) => {
  const {
    category,
    intent,
    condition,
    city,
    search,
    minPrice,
    maxPrice,
    page = 1,
    limit = 12,
  } = req.query;

  // const filter = { status: "available" };

  // if (category) filter.category = category;
  // if (intent) {
  //   filter.$or = [
  //     { intents: intent },
  //     { intents: { $exists: false }, intent },
  //   ];
  // }
  // if (condition) filter.condition = formatCondition(condition);

  // if (city) {
  //   filter["location.city"] = {
  //     $regex: city,
  //     $options: "i",
  //   };
  // }

  // if (search) {
  //   filter.$or = [
  //     { title: { $regex: search, $options: "i" } },
  //     { company: { $regex: search, $options: "i" } },
  //     { description: { $regex: search, $options: "i" } },
  //   ];
  // }





  //---------------------------------------------------------------------------------------------

const filter = { status: "available" };

if (category) filter.category = category;

if (intent) {
  filter.$or = [
    { intents: intent },
    { intents: { $exists: false }, intent },
  ];
}

if (search) {
  filter.$and = [
    {
      $or: [
        { title: { $regex: search, $options: "i" } },
        { company: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ],
    },
  ];
}
//----------------------------------------------------------------------------------------------







  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};

    if (minPrice !== undefined) {
      filter.price.$gte = Number(minPrice);
    }

    if (maxPrice !== undefined) {
      filter.price.$lte = Number(maxPrice);
    }
  }

  const currentPage = Math.max(1, Number(page));
  const pageLimit = Math.min(50, Math.max(1, Number(limit)));
  const skip = (currentPage - 1) * pageLimit;

  const [listings, totalListings] = await Promise.all([
    Listing.find(filter)
      .populate("seller", "fullname email avatar phone")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageLimit),

    Listing.countDocuments(filter),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        listings,
        pagination: {
          totalListings,
          currentPage,
          totalPages: Math.ceil(totalListings / pageLimit),
          hasNextPage: currentPage * pageLimit < totalListings,
        },
      },
      "Listings fetched successfully"
    )
  );
});

// 3. Get a single listing by ID
const getListingById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const listing = await Listing.findById(id).populate(
    "seller",
    "fullname email avatar phone"
  );

  if (!listing) {
    throw new ApiError(404, "Listing not found");
  }

  return res.status(200).json(
    new ApiResponse(200, listing, "Listing fetched successfully")
  );
});

// 4. Update listing
const updateListing = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const { id } = req.params;

  const listing = await Listing.findById(id);

  if (!listing) {
    throw new ApiError(404, "Listing not found");
  }

  if (listing.seller.toString() !== userId.toString()) {
    throw new ApiError(403, "You are not allowed to update this listing");
  }

  const updateData = await prepareListingData(
  req.body,
  true,
  listing.category
);

  const updatedListing = await Listing.findByIdAndUpdate(
    id,
    { $set: updateData },
    {
      new: true,
      runValidators: true,
    }
  ).populate("seller", "fullname email avatar phone");

  return res.status(200).json(
    new ApiResponse(200, updatedListing, "Listing updated successfully")
  );
});

// 5. Delete listing
const deleteListing = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const { id } = req.params;

  const listing = await Listing.findById(id);

  if (!listing) {
    throw new ApiError(404, "Listing not found");
  }

  if (listing.seller.toString() !== userId.toString()) {
    throw new ApiError(403, "You are not allowed to delete this listing");
  }

  await Listing.findByIdAndDelete(id);

  return res.status(200).json(
    new ApiResponse(200, {}, "Listing deleted successfully")
  );
});

// 6. Get listings created by logged-in user
const getMyListings = asyncHandler(async (req, res) => {
  const userId = getUserId(req);

  const listings = await Listing.find({ seller: userId })
    .populate("seller", "fullname email avatar phone")
    .sort({ createdAt: -1 });

  return res.status(200).json(
    new ApiResponse(200, listings, "Your listings fetched successfully")
  );
});

// Calculate distance between two coordinates (in kilometres)
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const toRadians = (value) => (value * Math.PI) / 180;

  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;

  return (
    earthRadius *
    2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  );
};

// 7. Get nearby listings
const getNearbyListings = asyncHandler(async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const radiusKm = Number(req.query.radiusKm || 15);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    !Number.isFinite(radiusKm) ||
    radiusKm <= 0
  ) {
    throw new ApiError(400, "Valid latitude, longitude and radius are required");
  }

  const listings = await Listing.find({ status: "available" })
    .populate("seller", "fullname email avatar phone");

  const nearbyListings = listings
    .map((listing) => {
      const distance = calculateDistance(
        lat,
        lng,
        listing.location.lat,
        listing.location.lng
      );

      return {
        ...listing.toObject(),
        distance: Number(distance.toFixed(2)),
      };
    })
    .filter((listing) => listing.distance <= radiusKm)
    .sort((a, b) => a.distance - b.distance);

  return res.status(200).json(
    new ApiResponse(
      200,
      nearbyListings,
      "Nearby listings fetched successfully"
    )
  );
});

export {
  createListing,
  getAllListings,
  getListingById,
  updateListing,
  deleteListing,
  getMyListings,
  getNearbyListings,
};