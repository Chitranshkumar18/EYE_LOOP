import express from "express";
import listingRoutes from "./routes/listing.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import orderRoutes from "./routes/order.routes.js";
import userRoutes from "./routes/user.routes.js";
import saveRoutes from "./routes/save.routes.js";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import helmet from "helmet";
import { apiLimiter } from "./middlewares/rateLimit.middleware.js";

dotenv.config();

const app = express();

////////////////////////////////////////

// Render runs the app behind a trusted proxy
app.set("trust proxy", 1);

// Production security headers
app.use(
  helmet({
    // CSP will be configured after checking all frontend resources
    contentSecurityPolicy: false,

    // Allow Cloudinary images
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },

    // Preserve compatibility with Google login popups
    crossOriginOpenerPolicy: {
      policy: "same-origin-allow-popups",
    },
  })
);

///////////////////////////////////////////////////////////////

const allowedOrigins = [
  process.env.FRONTEND_URL,
  ...(process.env.NODE_ENV !== "production"
    ? ["http://localhost:5173", "http://localhost:5174"]
    : []),
].filter(Boolean);



app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        const corsError = new Error("Not allowed by CORS");
        corsError.statusCode = 403;
        return callback(corsError);
    },
    credentials: true,
}));


// CSRF protection using Origin validation
app.use("/api/v1", (req, res, next) => {
    const safeMethods = ["GET", "HEAD", "OPTIONS"];

    if (safeMethods.includes(req.method)) {
        return next();
    }

    const origin = req.get("Origin");

    if (!origin || !allowedOrigins.includes(origin)) {
        return res.status(403).json({
            success: false,
            message: "Request blocked: Invalid origin",
        });
    }

    next();
});



///////////////////////////////////////////////////////////////
// Apply rate limiting to all API routes
app.use("/api/v1", apiLimiter);
//////////////////////////////////////////////

app.use(express.json({ limit: "15mb" }));
app.use(cookieParser());

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EYE LOOP Backend is running!"
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/listings", listingRoutes);
app.use("/api/v1/chats", chatRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/saved", saveRoutes);

// Central error-handling middleware
// app.use((err, req, res, next) => {
//   const statusCode = err?.statusCode || 500;
//   const message = err?.message || "Internal Server Error";

//   res.status(statusCode).json({
//     success: false,
//     message,
//     errors: err?.errors || [],
//     ...(process.env.NODE_ENV === "development" && { stack: err?.stack }),
//   });
// });



// Central error-handling middleware
app.use((err, req, res, next) => {
  const statusCode = err?.statusCode || err?.status || 500;
  const isProduction = process.env.NODE_ENV === "production";

  let message = err?.message || "Internal Server Error";

  if (statusCode === 413) {
    message = "Request payload is too large";
  } else if (statusCode >= 500 && isProduction) {
    message = "Internal Server Error";
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors: err?.errors || [],
    ...(!isProduction && err?.stack && { stack: err.stack }),
  });
});



export { app };
export default app;
