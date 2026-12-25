import api from "./authApi";
import { mapBackendListing } from "./listingApi";

// Fetch logged-in user's saved listings from MongoDB
export const getSavedListingsApi = async () => {
  const response = await api.get("/saved");
  const listings = Array.isArray(response.data?.data) ? response.data.data : [];
  return listings.map(mapBackendListing).filter(Boolean);
};

// Save a listing
export const saveListingApi = async (listingId) => {
  const response = await api.post(`/saved/${listingId}`);
  return response.data?.data || null;
};

// Remove a listing from saved listings
export const removeSavedListingApi = async (listingId) => {
  const response = await api.delete(`/saved/${listingId}`);
  return response.data?.data || null;
};

// Toggle save / unsave a listing
export const toggleSavedListingApi = async (listingId) => {
  const response = await api.patch(`/saved/${listingId}/toggle`);
  return response.data?.data || { listingId, isSaved: false };
};
