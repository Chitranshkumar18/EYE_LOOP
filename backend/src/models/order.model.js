import mongoose, { Schema } from "mongoose";

const orderSchema = new Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    company: {
      type: String,
      trim: true,
      default: "",
    },

    category: {
      type: String,
      enum: ["prescription", "fashion"],
      required: true,
    },

    condition: {
      type: String,
      default: "",
    },

    intent: {
      type: String,
      enum: ["sell", "exchange", "donate"],
      default: "sell",
    },

    price: {
      type: Number,
      min: 0,
      default: 0,
    },

    imageUrl: {
      type: String,
      default: "",
    },

    frameStyle: {
      type: String,
      default: "",
    },

    location: {
      area: {
        type: String,
        default: "",
      },
      city: {
        type: String,
        default: "",
      },
      lat: {
        type: Number,
        default: 0,
      },
      lng: {
        type: Number,
        default: 0,
      },
    },

    status: {
      type: String,
      enum: ["sold", "exchanged", "donated"],
      default: "sold",
    },

    soldAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const Order = mongoose.model("Order", orderSchema);
export default Order;
