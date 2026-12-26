import mongoose from "mongoose";
import Chat from "../models/chat.model.js";
import Message from "../models/message.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {
  emitNewMessage,
  emitMessagesRead,
  emitMessageDeleted,
} from "../socket/socket.js";

// Get authenticated user's ID
const getUserId = (req) => {
  const userId = req.user?._id || req.user?.id;

  if (!userId) {
    throw new ApiError(401, "Please login to continue");
  }

  return userId;
};

// Verify chat exists and logged-in user is a participant
const getAuthorizedChat = async (chatId, userId) => {
  if (!chatId || !mongoose.Types.ObjectId.isValid(chatId)) {
    throw new ApiError(400, "Valid chat ID is required");
  }

  const chat = await Chat.findById(chatId);

  if (!chat) {
    throw new ApiError(404, "Chat not found");
  }

  const isParticipant = chat.participants.some(
    (participant) => String(participant) === String(userId)
  );

  if (!isParticipant) {
    throw new ApiError(403, "You are not allowed to access this chat");
  }

  return chat;
};

// 1. Send a text message in a chat
const sendMessage = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const body = req.body || {};
  const chatId = body.chatId || body.chat || req.params?.chatId;
  const rawText = body.text;

if (typeof rawText !== "string" || !rawText.trim()) { // add message max length
  throw new ApiError(400, "Message text is required");
}

if (rawText.trim().length > 5000) {
  throw new ApiError(400, "Message cannot exceed 5000 characters");
}

  const chat = await getAuthorizedChat(chatId, userId);

  if (!chat.isActive) {
    throw new ApiError(400, "This chat is no longer active");
  }

  const text = rawText.trim();

  const message = await Message.create({
    chat: chat._id,
    sender: userId,
    text,
  });

  chat.lastMessage = text;
  chat.lastMessageAt = message.createdAt || new Date();
  await chat.save();

  const createdMessage = await Message.findById(message._id).populate(
    "sender",
     "fullname email avatar"
  );

  emitNewMessage(chat, createdMessage);

  return res
    .status(201)
    .json(new ApiResponse(201, createdMessage, "Message sent successfully"));
});

// 2. Get all messages for a particular chat
const getMessages = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const chatId = req.params.chatId || req.params.id;

  const chat = await getAuthorizedChat(chatId, userId);

  const messages = await Message.find({ chat: chat._id })
    .populate("sender", "fullname email avatar")
    .sort({ createdAt: 1 });

  return res
    .status(200)
    .json(new ApiResponse(200, messages, "Messages fetched successfully"));
});

// 3. Mark all received unread messages in a chat as read
const markMessagesAsRead = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const body = req.body || {};
  const chatId = req.params.chatId || req.params.id || body.chatId || body.chat;

  const chat = await getAuthorizedChat(chatId, userId);

  const readAt = new Date();
  const result = await Message.updateMany(
    {
      chat: chat._id,
      sender: { $ne: userId },
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt,
      },
    }
  );

  emitMessagesRead(chat, userId, readAt, result.modifiedCount);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { modifiedCount: result.modifiedCount },
        "Messages marked as read successfully"
      )
    );
});

// 4. Delete a message sent by the logged-in user
const deleteMessage = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const messageId = req.params.messageId || req.params.id;

  if (!messageId || !mongoose.Types.ObjectId.isValid(messageId)) {
    throw new ApiError(400, "Invalid message ID");
  }

const message = await Message.findById(messageId);

if (!message) {
  throw new ApiError(404, "Message not found");
}

// Verify that the logged-in user belongs to this message's chat
await getAuthorizedChat(message.chat, userId);

if (String(message.sender) !== String(userId)) {
  throw new ApiError(403, "You are not allowed to delete this message");
}

  await Message.findByIdAndDelete(messageId);

  // Keep parent chat's lastMessage metadata in sync
  const latestMessage = await Message.findOne({ chat: message.chat }).sort({
    createdAt: -1,
  });

  let updatedChat;
  if (latestMessage) {
    updatedChat = await Chat.findByIdAndUpdate(
      message.chat,
      {
        $set: {
          lastMessage: latestMessage.text,
          lastMessageAt: latestMessage.createdAt,
        },
      },
      { new: true }
    );
  } else {
    const chat = await Chat.findById(message.chat).select("createdAt");
    updatedChat = await Chat.findByIdAndUpdate(
      message.chat,
      {
        $set: {
          lastMessage: "",
          lastMessageAt: chat?.createdAt || new Date(),
        },
      },
      { new: true }
    );
  }

  if (updatedChat) {
    emitMessageDeleted(
      updatedChat,
      messageId,
      updatedChat.lastMessage,
      updatedChat.lastMessageAt
    );
  }

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Message deleted successfully"));
});

export { sendMessage, getMessages, markMessagesAsRead, deleteMessage };
