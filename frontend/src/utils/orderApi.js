import api from "./authApi";

const CONDITION_LABELS = {
  new: "New",
  "like-new": "Like New",
  good: "Good",
  fair: "Fair",
};

const mapBackendOrder = (order) => {
  if (!order || typeof order !== "object") return null;

  return {
    ...order,
    id: String(order._id || order.id || ""),
    listingId: String(order.listingId || ""),
    condition:
      CONDITION_LABELS[String(order.condition || "").toLowerCase()] ||
      order.condition ||
      "",
    area: order.location?.area || "",
    createdAt: order.soldAt || order.createdAt || new Date().toISOString(),
  };
};

// Move a listing to the orders collection in MongoDB and remove it from listings
export const markListingSoldApi = async (listingId) => {
  const response = await api.post(`/orders/mark-sold/${listingId}`);
  const data = response.data?.data || {};
  return {
    order: mapBackendOrder(data.order),
    listingId: String(data.listingId || listingId),
  };
};

// Fetch logged-in user's orders from MongoDB
export const getMyOrdersApi = async () => {
  const response = await api.get("/orders");
  const orders = Array.isArray(response.data?.data) ? response.data.data : [];
  return orders.map(mapBackendOrder).filter(Boolean);
};
