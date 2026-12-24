import api from "./authApi";

// Create or retrieve existing chat
export const createOrGetChatApi = async (listingId, receiverId) => {
  const body = { listingId };
  if (receiverId) {
    body.receiverId = receiverId;
  }

  const response = await api.post("/chats", body);
  return response.data?.data || null;
};

// Fetch logged-in user's conversations
export const getMyChatsApi = async () => {
  const response = await api.get("/chats");
  return Array.isArray(response.data?.data) ? response.data.data : [];
};

// Fetch a particular conversation
export const getChatByIdApi = async (chatId) => {
  const response = await api.get(`/chats/${chatId}`);
  return response.data?.data || null;
};

// Fetch messages
export const getMessagesApi = async (chatId) => {
  const response = await api.get(`/chats/${chatId}/messages`);
  return Array.isArray(response.data?.data) ? response.data.data : [];
};

// Send message
export const sendMessageApi = async (chatId, text) => {
  const response = await api.post(`/chats/${chatId}/messages`, { text });
  return response.data?.data || null;
};

// Mark messages as read
export const markMessagesReadApi = async (chatId) => {
  const response = await api.patch(`/chats/${chatId}/read`);
  return response.data?.data || null;
};

// Delete message
export const deleteMessageApi = async (messageId) => {
  const response = await api.delete(`/chats/messages/${messageId}`);
  return response.data;
};
