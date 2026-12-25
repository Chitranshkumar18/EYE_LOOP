import api, { mapBackendUser } from "./authApi";

// Get logged-in user's profile
export const getUserProfileApi = async () => {
  const response = await api.get("/users/me");
  return mapBackendUser(response.data?.data);
};

// Update logged-in user's profile details (fullname, email, phone)
export const updateUserProfileApi = async (updates) => {
  const response = await api.patch("/users/me", updates);
  return mapBackendUser(response.data?.data);
};

// Update or remove logged-in user's profile image (pass "" or null to remove)
export const updateProfileImageApi = async (avatar) => {
  const response = await api.patch("/users/avatar", { avatar });
  return mapBackendUser(response.data?.data);
};

// Delete all listings belonging to logged-in user
export const deleteUserListingsApi = async () => {
  const response = await api.delete("/users/listings");
  return response.data;
};

// Get a user's public profile and available listings
export const getUserPublicProfileApi = async (userId) => {
  const response = await api.get(`/users/${userId}`);
  return response.data?.data || null;
};
