
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import Chat from "../models/chat.model.js";

const allowedOrigins = [
  process.env.FRONTEND_URL,
  ...(process.env.NODE_ENV !== "production"
    ? ["http://localhost:5173", "http://localhost:5174"]
    : []),
].filter(Boolean);


// userId -> Set<socketId> (multi-tab safe)
const onlineUsers = new Map();

let ioInstance = null;

function parseCookies(cookieHeader = "") {
  const cookies = {};

  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");

    if (idx === -1) continue;

    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();

    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      // Ignore malformed cookie values
      continue;
    }
  }

  return cookies;
}

export function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (origin && allowedOrigins.includes(origin)) {
          return callback(null, true);
        }

        return callback(new Error("Not allowed by Socket.IO CORS"));
      },
      credentials: true,
    },

    // Validate origin for WebSocket and polling handshakes
    allowRequest: (req, callback) => {
      const origin = req.headers.origin;

      if (origin && allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback("Not allowed by Socket.IO Origin");
    },

    transports: ["websocket", "polling"],
  });

  // Authenticate every socket using HttpOnly accessToken cookie
  ioInstance.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie);
      const token = cookies.accessToken;

      if (!token) {
        return next(new Error("Unauthorized: missing access token"));
      }

      const decoded = jwt.verify(
        token,
        process.env.ACCESS_TOKEN_SECRET
      );

      const user = await User.findById(decoded._id)
        .select("_id fullname isActive");

      if (!user || user.isActive === false) {
        return next(new Error("Unauthorized: invalid user"));
      }

      socket.userId = String(user._id);
      socket.userName = user.fullname || "User";

      next();
    } catch {
      next(new Error("Unauthorized: invalid or expired access token"));
    }
  });

  ioInstance.on("connection", (socket) => {
    const userId = socket.userId;

    // Per-socket event rate limiter
    const eventLimits = new Map();

    const isRateLimited = (eventName, limit, windowMs) => {
      const now = Date.now();

      const timestamps = eventLimits.get(eventName) || [];

      const recentTimestamps = timestamps.filter(
        (timestamp) => now - timestamp < windowMs
      );

      if (recentTimestamps.length >= limit) {
        eventLimits.set(eventName, recentTimestamps);
        return true;
      }

      recentTimestamps.push(now);
      eventLimits.set(eventName, recentTimestamps);

      return false;
    };

    // Join personal room for chat-list and unread-count updates
    socket.join(`user:${userId}`);

    // Track online presence across multiple browser tabs
    const existingSockets = onlineUsers.get(userId);

    const wasOffline =
      !existingSockets || existingSockets.size === 0;

    const socketsSet = existingSockets || new Set();

    socketsSet.add(socket.id);
    onlineUsers.set(userId, socketsSet);

    // Send currently online users to this socket
    socket.emit("presence:list", Array.from(onlineUsers.keys()));

    if (wasOffline) {
      ioInstance.emit("presence:update", {
        userId,
        isOnline: true,
      });
    }

    // Join chat room after verifying participation
    socket.on("chat:join", async (chatId) => {
      if (isRateLimited("chat:join", 10, 60000)) return;

      try {
        if (!chatId || typeof chatId !== "string") return;

        const chat = await Chat.findById(chatId)
          .select("participants")
          .lean();

        if (!chat) return;

        const isParticipant = chat.participants.some(
          (id) => String(id) === userId
        );

        if (!isParticipant) return;

        socket.join(`chat:${chatId}`);
      } catch (err) {
        console.error("[socket] chat:join error:", err?.message);
      }
    });

    // Leave chat room and clear typing indicator
    socket.on("chat:leave", (chatId) => {
      if (isRateLimited("chat:leave", 10, 10000)) return;

      if (!chatId || typeof chatId !== "string") return;

      socket.leave(`chat:${chatId}`);

      socket.to(`chat:${chatId}`).emit("typing:update", {
        chatId,
        userId,
        userName: socket.userName,
        isTyping: false,
      });
    });

    // Start typing indicator
    socket.on("typing:start", ({ chatId } = {}) => {
      if (isRateLimited("typing", 30, 10000)) return;

      if (!chatId || !socket.rooms.has(`chat:${chatId}`)) return;

      socket.to(`chat:${chatId}`).emit("typing:update", {
        chatId,
        userId,
        userName: socket.userName,
        isTyping: true,
      });
    });

    // Stop typing indicator
    socket.on("typing:stop", ({ chatId } = {}) => {
      if (isRateLimited("typing", 30, 10000)) return;

      if (!chatId || !socket.rooms.has(`chat:${chatId}`)) return;

      socket.to(`chat:${chatId}`).emit("typing:update", {
        chatId,
        userId,
        userName: socket.userName,
        isTyping: false,
      });
    });

    // Clean up presence on disconnect
    socket.on("disconnect", () => {
      const userSockets = onlineUsers.get(userId);

      if (userSockets) {
        userSockets.delete(socket.id);

        if (userSockets.size === 0) {
          onlineUsers.delete(userId);

          ioInstance.emit("presence:update", {
            userId,
            isOnline: false,
            lastSeenAt: new Date().toISOString(),
          });
        }
      }
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

// Emit newly created message and chat-list update
export function emitNewMessage(chat, message) {
  if (!ioInstance || !chat || !message) return;

  const chatId = String(chat._id);
  const senderId = String(message.sender?._id || message.sender);

  ioInstance.to(`chat:${chatId}`).emit("message:new", {
    chatId,
    message,
  });

  for (const participant of chat.participants || []) {
    const participantId = String(participant._id || participant);

    ioInstance.to(`user:${participantId}`).emit("chat:updated", {
      chatId,
      lastMessage: message.text,
      lastMessageAt:
        message.createdAt || new Date().toISOString(),
      senderId,
      incrementUnread: participantId !== senderId,
    });
  }
}

// Emit read receipt
export function emitMessagesRead(
  chat,
  readerId,
  readAt,
  modifiedCount
) {
  if (!ioInstance || !chat) return;

  const chatId = String(chat._id);

  const payload = {
    chatId,
    readerId: String(readerId),
    readAt:
      readAt instanceof Date
        ? readAt.toISOString()
        : readAt,
  };

  if (modifiedCount > 0) {
    ioInstance.to(`chat:${chatId}`).emit("messages:read", payload);
  }

  // Sync unread count across reader's tabs
  ioInstance.to(`user:${String(readerId)}`).emit("chat:read", {
    chatId,
  });
}

// Emit deleted message and updated chat metadata
export function emitMessageDeleted(
  chat,
  messageId,
  lastMessage,
  lastMessageAt
) {
  if (!ioInstance || !chat) return;

  const chatId = String(chat._id);

  ioInstance.to(`chat:${chatId}`).emit("message:deleted", {
    chatId,
    messageId: String(messageId),
  });

  for (const participant of chat.participants || []) {
    const participantId = String(participant._id || participant);

    ioInstance.to(`user:${participantId}`).emit("chat:updated", {
      chatId,
      lastMessage: lastMessage || "",
      lastMessageAt:
        lastMessageAt instanceof Date
          ? lastMessageAt.toISOString()
          : lastMessageAt || new Date().toISOString(),
      incrementUnread: false,
    });
  }
}

// Emit newly created conversation
export function emitChatCreated(chat) {
  if (!ioInstance || !chat) return;

  for (const participant of chat.participants || []) {
    const participantId = String(participant._id || participant);

    ioInstance.to(`user:${participantId}`).emit("chat:created", {
      chat: {
        ...chat.toObject(),
        unreadCount: 0,
      },
    });
  }
}
