import { io } from "socket.io-client";

function getSocketUrl() {
  const apiBase = (import.meta.env.VITE_API_BASE_URL || "").trim();
  if (!apiBase) return "";
  // Strip trailing "/api/v1" (or "/api/...") so Socket.IO connects to the server origin
  return apiBase.replace(/\/api\/v\d+\/?$/i, "").replace(/\/+$/, "");
}

let socket = null;

export function connectSocket() {
  const url = getSocketUrl();
  if (!url) return null;

  if (socket) {
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  socket = io(url, {
    withCredentials: true,
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1500,
  });

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}
