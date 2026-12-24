import api from "./authApi";

const CONDITION_LABELS = {
  new: "New",
  "like-new": "Like New",
  good: "Good",
  fair: "Fair",
};

function getInitials(fullName) {
  if (!fullName || typeof fullName !== "string") return "U";

  return (
    fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U"
  );
}

export const mapBackendListing = (listing) => {
  if (!listing || typeof listing !== "object") return null;

  const sellerObj =
    listing.seller && typeof listing.seller === "object"
      ? listing.seller
      : null;

  const sellerName =
    (
      sellerObj?.fullname ||
      sellerObj?.fullName ||
      sellerObj?.FullName ||
      sellerObj?.name ||
      "Seller"
    ).trim() || "Seller";

  const intent =
    listing.intent ||
    (Array.isArray(listing.intents) && listing.intents[0]) ||
    "sell";

  const intents =
    Array.isArray(listing.intents) && listing.intents.length > 0
      ? listing.intents
      : [intent];

  const normalizedCondition =
    CONDITION_LABELS[String(listing.condition || "").toLowerCase()] ||
    listing.condition ||
    "Good";

  const mapped = {
    ...listing,
    id: String(listing._id || listing.id || ""),
    title: listing.title || "",
    company: listing.company || "",
    description: listing.description || "",
    category: listing.category || "prescription",
    condition: normalizedCondition,
    price: Number(listing.price ?? 0),
    intent,
    intents,
    frameStyle: listing.frameStyle || "",
    imageUrl:
      (Array.isArray(listing.images) && listing.images[0]) ||
      listing.imageUrl ||
      null,
    images: Array.isArray(listing.images)
      ? listing.images
      : listing.imageUrl
        ? [listing.imageUrl]
        : [],
    status: listing.status || "available",
    createdAt: listing.createdAt || new Date().toISOString(),
    seller: {
      id: sellerObj
        ? String(sellerObj._id || sellerObj.id || "")
        : String(listing.seller || ""),
      name: sellerName,
      initials: getInitials(sellerName),
      email: sellerObj?.email || sellerObj?.Email || "",
      phone: sellerObj?.phone || "",
      avatarUrl: sellerObj?.avatar || sellerObj?.avatarUrl || "",
      verified: Boolean(sellerObj?.isEmailVerified ?? sellerObj?.verified ?? true),
      rating: typeof sellerObj?.rating === "number" ? sellerObj.rating : 5.0,
    },
    location: {
      area: listing.location?.area || "",
      city: listing.location?.city || "",
      lat: Number(listing.location?.lat ?? 0),
      lng: Number(listing.location?.lng ?? 0),
      fullAddress: listing.location?.fullAddress || "",
    },
  };

  if (mapped.category === "prescription") {
    mapped.saleType = listing.saleType || "with-frame";
    if (listing.prescription && typeof listing.prescription === "object") {
      mapped.prescription = {
        rightSph: Number(listing.prescription.rightSph ?? 0),
        leftSph: Number(listing.prescription.leftSph ?? 0),
        rightCyl: Number(listing.prescription.rightCyl ?? 0),
        leftCyl: Number(listing.prescription.leftCyl ?? 0),
        rightAxis: Number(
          listing.prescription.rightAxis ?? listing.prescription.axis ?? 0
        ),
        leftAxis: Number(
          listing.prescription.leftAxis ?? listing.prescription.axis ?? 0
        ),
        pd: Number(listing.prescription.pd ?? 62),
      };
    }
  } else {
    delete mapped.saleType;
    delete mapped.prescription;
  }

  return mapped;
};

export const getAllListingsApi = async (params = {}) => {
  const response = await api.get("/listings", { params });
  const listings = response.data?.data?.listings || [];
  return listings.map(mapBackendListing).filter(Boolean);
};

export const getListingByIdApi = async (id) => {
  const response = await api.get(`/listings/${id}`);
  return mapBackendListing(response.data?.data);
};

export const getMyListingsApi = async () => {
  const response = await api.get("/listings/my-listings");
  const listings = response.data?.data || [];
  return listings.map(mapBackendListing).filter(Boolean);
};

export const getNearbyListingsApi = async ({
  lat,
  lng,
  radiusKm = 15,
}) => {
  const response = await api.get("/listings/nearby", {
    params: { lat, lng, radiusKm },
  });
  const listings = response.data?.data || [];
  return listings.map(mapBackendListing).filter(Boolean);
};

export const createListingApi = async (listingData) => {
  const response = await api.post("/listings", listingData);
  return mapBackendListing(response.data?.data);
};

export const updateListingApi = async (id, listingData) => {
  const response = await api.patch(`/listings/${id}`, listingData);
  return mapBackendListing(response.data?.data);
};

export const deleteListingApi = async (id) => {
  const response = await api.delete(`/listings/${id}`);
  return response.data;
};
