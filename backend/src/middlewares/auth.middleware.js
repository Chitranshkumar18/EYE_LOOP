import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

const verifyJWT = asyncHandler(async (req, _, next) => {
  const authHeader = req.header("Authorization");
  const token =
    req.cookies?.accessToken ||
    (authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null);

  if (!token) {
    throw new ApiError(401, "Unauthorized request");
  }

  if (!process.env.ACCESS_TOKEN_SECRET) {
    throw new ApiError(500, "Access token secret is missing");
  }

  let decodedToken;

  try {
    decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
  } catch (error) {
    if (error?.name === "TokenExpiredError") {
      throw new ApiError(401, "Access token has expired");
    }

    throw new ApiError(401, error?.message || "Invalid access token");
  }

  const user = await User.findById(decodedToken?._id).select(
    "-password -Password -refreshToken"
  );

  if (!user) {
    throw new ApiError(401, "Invalid access token");
  }

  if (user.isActive === false) {
    throw new ApiError(403, "Your account has been deactivated");
  }

  req.user = user;
  next();
});

export { verifyJWT };
