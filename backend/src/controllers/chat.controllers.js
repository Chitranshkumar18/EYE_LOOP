import mongoose from "mongoose";
import Chat from "../models/chat.model.js";
import Listing from "../models/Listing.model.js";
import Message from "../models/message.model.js";
import { User } from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { emitChatCreated } from "../socket/socket.js";


// 1. Create a new chat between buyer and seller, or return existing chat
// 2. Get all conversations for the logged-in user
// 3. Get details of a specific chat by ID



// Get authenticated user's ID
const getUserId = (req) => {
  const userId = req.user?._id || req.user?.id;

  if (!userId) {
    throw new ApiError(401, "Please login to continue");
  }

  return userId;
};

const populateChat = (query) =>
  query
    .populate("participants", "fullname email avatar phone")
    .populate({
      path: "listing",
      select:
        "title company images frameStyle price intent intents category status location seller",
      populate: {
        path: "seller",
        select: "fullname email avatar phone",
      },
    });

// 1. Create a new chat between buyer and seller, or return existing chat
const createOrGetChat = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const body = req.body || {};
  const listingId = body.listingId || body.listing || req.params?.listingId;

  if (!listingId || !mongoose.Types.ObjectId.isValid(listingId)) {
    throw new ApiError(400, "Valid listing ID is required");
  }

  const listing = await Listing.findById(listingId);

  if (!listing) {
    throw new ApiError(404, "Listing not found");
  }

  const isSeller = String(listing.seller) === String(userId); //Checks whether the logged-in user is the seller.
  let otherUserId = listing.seller;

  if (isSeller) {
    const requestedParticipant =
      body.buyerId || body.receiverId || body.participantId;

    if (!requestedParticipant) {
      throw new ApiError(400, "You cannot start a chat with yourself");
    }

    if (!mongoose.Types.ObjectId.isValid(requestedParticipant)) {
      throw new ApiError(400, "Valid participant ID is required");
    }

    if (String(requestedParticipant) === String(userId)) {
      throw new ApiError(400, "You cannot start a chat with yourself");
    }

    const otherUser = await User.findById(requestedParticipant).select("_id");

    if (!otherUser) {
      throw new ApiError(404, "Participant not found");
    }

    otherUserId = otherUser._id;
  }

  const existingChat = await populateChat(
    Chat.findOne({
      listing: listingId,
      participants: { $all: [userId, otherUserId], $size: 2 },
    })
  );

  if (existingChat) {
    return res
      .status(200)
      .json(new ApiResponse(200, existingChat, "Chat fetched successfully"));
  }

  // Sort participant IDs consistently to match the unique compound index
  const participants = [String(userId), String(otherUserId)].sort();
  const participantKey = participants.join("_");

  let chatId;

  try {
    const newChat = await Chat.create({
      listing: listingId,
      participants,
      participantKey,
    });
    chatId = newChat._id;
  } catch (error) {
    if (error?.code === 11000) {
      const concurrentChat = await populateChat(
        Chat.findOne({
          listing: listingId,
          participants: { $all: [userId, otherUserId], $size: 2 },
        })
      );

      if (concurrentChat) {
        return res
          .status(200)
          .json(
            new ApiResponse(200, concurrentChat, "Chat fetched successfully")
          );
      }
    }

    throw error;
  }

  const createdChat = await populateChat(Chat.findById(chatId));

  emitChatCreated(createdChat);

  return res
    .status(201)
    .json(new ApiResponse(201, createdChat, "Chat created successfully"));
});

// 2. Get all conversations for the logged-in user
const getMyChats = asyncHandler(async (req, res) => {
  const userId = getUserId(req);

  const chats = await populateChat(
    Chat.find({
      participants: userId,
      isActive: true,
    }).sort({ lastMessageAt: -1, updatedAt: -1 })//These are used for sorting chat documents in descending order (newest first) in MongoDB.
  );

  const chatIds = chats.map((chat) => chat._id);
  const unreadCountsMap = new Map();

  if (chatIds.length > 0) {
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const unreadAggregation = await Message.aggregate([
      {
        $match: {
          chat: { $in: chatIds },
          sender: { $ne: userObjectId },
          isRead: false,
        },
      },
      {
        $group: {
          _id: "$chat",
          count: { $sum: 1 },
        },
      },
    ]);

    for (const entry of unreadAggregation) {
      unreadCountsMap.set(String(entry._id), entry.count);
    }
  }

  const chatsWithUnreadCount = chats.map((chat) => ({
    ...chat.toObject(),
    unreadCount: unreadCountsMap.get(String(chat._id)) || 0,
  }));

  return res
    .status(200)
    .json(
      new ApiResponse(200, chatsWithUnreadCount, "Chats fetched successfully")
    );
});

// 3. Get details of a specific chat by ID
const getChatById = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const chatId = req.params.id || req.params.chatId;

  if (!chatId || !mongoose.Types.ObjectId.isValid(chatId)) {
    throw new ApiError(400, "Invalid chat ID");
  }

  const chat = await populateChat(Chat.findById(chatId));

  if (!chat) {
    throw new ApiError(404, "Chat not found");
  }

  const isParticipant = chat.participants.some(
    (participant) => String(participant._id || participant) === String(userId)
  );

  if (!isParticipant) {
    throw new ApiError(403, "You are not allowed to access this chat");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, chat, "Chat details fetched successfully"));
});

export { createOrGetChat, getMyChats, getChatById };
