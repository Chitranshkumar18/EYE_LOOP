
import mongoose from "mongoose";

const chatSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
    },

    // Deterministic sorted pair key (e.g. "id1_id2") so multiple buyers can chat on the same listing
    participantKey: {
      type: String,
      required: true,
    },

    lastMessage: {
      type: String,
      default: "",
    },

    lastMessageAt: {
      type: Date,
      default: Date.now,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate chats for the same listing and participant pair
chatSchema.index(
  { listing: 1, participantKey: 1 },
  {
    unique: true,
    partialFilterExpression: { participantKey: { $type: "string" } },
  }
);

const Chat = mongoose.model("Chat", chatSchema);

export default Chat;
