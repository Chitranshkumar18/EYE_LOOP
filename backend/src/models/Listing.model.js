
import mongoose, {Schema} from "mongoose";

const prescriptionSchema = new Schema(
  {
    rightSph: {
      type: Number,
      required: true,
    },
    leftSph: {
      type: Number,
      required: true,
    },
    rightCyl: {
      type: Number,
      default: 0,
    },
    leftCyl: {
      type: Number,
      default: 0,
    },
    rightAxis: {
      type: Number,
      min: 0,
      max: 180,
    },
    leftAxis: {
      type: Number,
      min: 0,
      max: 180,
    },
    pd: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
);

const listingSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    company: {
      type: String,
      trim: true,
    },

    frameStyle: {
      type: String,
      default: "",
    },

    saleType: {
      type: String,
      enum: ["with-frame", "only-lens"],
      default: undefined,
    },

    description: {
      type: String,
      required: true,
    },

    category: {
      type: String,
      enum: ["prescription", "fashion"],
      required: true,
    },

    condition: {
      type: String,
      enum: ["new", "like-new", "good", "fair"],
      required: true,
    },

    images: {
      type: [String],
      required: true,
    },

    price: {
      type: Number,
      min: 0,
      required: true,
    },

    intent: {
      type: String,
      enum: ["sell", "exchange", "donate"],
      required: true,
    },
    intents: {
      type: [{
        type: String,
        enum: ["sell", "exchange", "donate"],
      }],
      default: undefined,
    },

    prescription: {
      type: prescriptionSchema,
      default: undefined,
    },

    location: {
      area: {
        type: String,
        required: true,
      },
      city: {
        type: String,
        required: true,
      },
      lat: {
        type: Number,
        required: true,
      },
      lng: {
        type: Number,
        required: true,
      },
    },

    status: {
      type: String,
      enum: ["available", "reserved", "sold", "exchanged", "donated"],
      default: "available",
    },
  },
  {
    timestamps: true,
  }
);


const Listing = mongoose.model("Listing", listingSchema);
export default Listing;