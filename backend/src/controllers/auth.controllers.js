
import { asyncHandler } from "../utils/asyncHandler.js";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const googleClient = new OAuth2Client();

const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
});

const generateAccessAndRefreshToken = async (user) => {
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    user.refreshToken = refreshToken;
    await user.save();

    return { accessToken, refreshToken };
};

const sendAuthResponse = (res, statusCode, user, tokens, message) => {
    return res
        .status(statusCode)
        .cookie("accessToken", tokens.accessToken, cookieOptions())
        .cookie("refreshToken", tokens.refreshToken, cookieOptions())
        .json(
            new ApiResponse(
                statusCode,
                {
                    user,
                    accessToken: tokens.accessToken,
                },
                message
            )
        );
};

// REGISTER
const registerUser = asyncHandler(async (req, res) => {
    const { fullname, email, password, phone } = req.body;

    const cleanName = fullname?.trim();
    const cleanEmail = email?.trim().toLowerCase();
    const cleanPhone = phone?.trim();

    if (!cleanName || !cleanEmail || !password) {
        throw new ApiError(400, "Full name, email and password are required");
    }

    if (password.length < 8) {
        throw new ApiError(400, "Password must be at least 8 characters");
    }

    if (cleanPhone && !/^\d{10}$/.test(cleanPhone)) {
        throw new ApiError(400, "Phone number must be exactly 10 digits");
    }

    const existingUser = await User.findOne({ email: cleanEmail });

    if (existingUser) {
        throw new ApiError(409, "Email is already registered");
    }

    const user = await User.create({
        fullname: cleanName,
        email: cleanEmail,
        password,
        phone: cleanPhone || null,
    });

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    );

    return res.status(201).json(
        new ApiResponse(
            201,
            createdUser,
            "User registered successfully. Please login."
        )
    );
});

// LOGIN
const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const cleanEmail = email?.trim().toLowerCase();

    if (!cleanEmail || !password) {
        throw new ApiError(400, "Email and password are required");
    }

    const user = await User.findOne({ email: cleanEmail });

    if (!user) {
        throw new ApiError(401, "Invalid email or password");
    }

    if (!user.isActive) {
        throw new ApiError(403, "Your account has been deactivated");
    }

    const isPasswordValid = await user.isPasswordCorrect(password);

    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid email or password");
    }

    user.lastLoginAt = new Date();

    const tokens = await generateAccessAndRefreshToken(user);

    const loggedInUser = await User.findById(user._id).select(
        "-password -refreshToken"
    );

    return sendAuthResponse(
        res,
        200,
        loggedInUser,
        tokens,
        "User logged in successfully"
    );
});

// GOOGLE LOGIN
const googleAuth = asyncHandler(async (req, res) => {
    const { credential } = req.body;

    if (!credential) {
        throw new ApiError(400, "Google credential is required");
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
        throw new ApiError(500, "Google Client ID is missing");
    }

    let ticket;

    try {
        ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: clientId,
        });
    } catch {
        throw new ApiError(401, "Invalid or expired Google credential");
    }

    const payload = ticket.getPayload();

    if (!payload?.sub || !payload?.email || !payload.email_verified) {
        throw new ApiError(401, "Google account verification failed");
    }

    const googleId = payload.sub;
    const email = payload.email.trim().toLowerCase();
    const fullname = payload.name?.trim();

    if (!fullname) {
        throw new ApiError(400, "Google account name is missing");
    }

    let user = await User.findOne({ googleId });

    if (!user) {
        user = await User.findOne({ email });

        if (user && user.googleId && user.googleId !== googleId) {
            throw new ApiError(409, "Google account does not match this email");
        }

        if (user) {
            user.googleId = googleId;
        }
    }

    if (user) {
        if (!user.isActive) {
            throw new ApiError(403, "Your account has been deactivated");
        }

        user.avatar = payload.picture || user.avatar;
        user.isEmailVerified = true;
        user.lastLoginAt = new Date();

        if (!user.fullname) {
            user.fullname = fullname;
        }

        await user.save();
    } else {
        user = await User.create({
            fullname,
            email,
            googleId,
            avatar: payload.picture || "",
            isEmailVerified: true,
            isActive: true,
            lastLoginAt: new Date(),
        });
    }

    const tokens = await generateAccessAndRefreshToken(user);

    const loggedInUser = await User.findById(user._id).select(
        "-password -refreshToken"
    );

    return sendAuthResponse(
        res,
        200,
        loggedInUser,
        tokens,
        "Google authentication successful"
    );
});

// LOGOUT
const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(req.user._id, {
        $set: { refreshToken: null },
    });

    return res
        .status(200)
        .clearCookie("accessToken", cookieOptions())
        .clearCookie("refreshToken", cookieOptions())
        .json(
            new ApiResponse(200, {}, "User logged out successfully")
        );
});

// REFRESH ACCESS TOKEN
const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies?.refreshToken;

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Refresh token is required");
    }

    let decodedToken;

    try {
        decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        );
    } catch {
        throw new ApiError(401, "Invalid or expired refresh token");
    }

    const user = await User.findById(decodedToken._id);

    if (!user || user.refreshToken !== incomingRefreshToken) {
        throw new ApiError(401, "Invalid refresh token");
    }

    if (!user.isActive) {
        throw new ApiError(403, "Your account has been deactivated");
    }

    const tokens = await generateAccessAndRefreshToken(user);

    return res
        .status(200)
        .cookie("accessToken", tokens.accessToken, cookieOptions())
        .cookie("refreshToken", tokens.refreshToken, cookieOptions())
        .json(
            new ApiResponse(
                200,
                { accessToken: tokens.accessToken },
                "Access token refreshed successfully"
            )
        );
});

// CHANGE PASSWORD
const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
        throw new ApiError(400, "Both passwords are required");
    }

    if (newPassword.length < 8) {
        throw new ApiError(400, "New password must be at least 8 characters");
    }

    const user = await User.findById(req.user._id);

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);

    if (!isPasswordCorrect) {
        throw new ApiError(400, "Old password is incorrect");
    }

    user.password = newPassword;
    user.refreshToken = null;
    await user.save();

    return res.status(200).json(
        new ApiResponse(200, {}, "Password changed successfully")
    );
});

// CURRENT USER
const getCurrentUser = asyncHandler(async (req, res) => {
    return res.status(200).json(
        new ApiResponse(
            200,
            req.user,
            "Current user fetched successfully"
        )
    );
});

export {
    googleAuth,
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
};
