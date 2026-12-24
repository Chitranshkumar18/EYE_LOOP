import { asyncHandler } from "../utils/asyncHandler.js"
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { ApiError} from "../utils/ApiError.js"
import { ApiResponse} from "../utils/ApiResponse.js"

const generateAccessAndRefreshToken = async(userId)=>{
    try {
        const user = await user.findById(userId)
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        user.refreshToken = refreshToken
        await user.save();


        return {accessToken, refreshToken};
        
    } catch (error) {
        throw new ApiError(500, "Something went wrong while genrating refresh and access token")
    }
}


const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};



const googleAuth = asyncHandler(async (req, res) => {
  const { credential } = req.body;

  // 1. Validate Google credential
  if (!credential || typeof credential !== "string") {
    throw new ApiError(400, "Google credential is required");
  }

  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new ApiError(500, "Google Client ID is missing");
  }

  // 2. Verify Google ID token
  let ticket;

  try {
    ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
  } catch {
    throw new ApiError(401, "Invalid or expired Google credential");
  }

  const payload = ticket.getPayload();

  if (
    !payload ||
    !payload.sub ||
    !payload.email ||
    !payload.email_verified
  ) {
    throw new ApiError(401, "Google account verification failed");
  }

  // 3. Extract Google user details
  const googleId = payload.sub;
  const email = payload.email.toLowerCase().trim();
  const fullName = payload.name?.trim();

  if (!fullName) {
    throw new ApiError(400, "Google account name is missing");
  }

  // 4. Find user using Google ID
  let user = await User.findOne({ googleId });

  // 5. If Google ID not found, search by email
  if (!user) {
    user = await User.findOne({ Email: email });

    if (user) {
      if (user.googleId && user.googleId !== googleId) {
        throw new ApiError(
          409,
          "This email is linked to another Google account"
        );
      }

      user.googleId = googleId;
    }
  }

  // 6. Existing user login
  if (user) {
    if (!user.isActive) {
      throw new ApiError(403, "Your account has been deactivated");
    }

    user.FullName = fullName;
    user.profileImage = payload.picture || user.profileImage;
    user.isEmailVerified = true;
    user.lastLoginAt = new Date();

    await user.save();
  }

  // 7. Create new Google user
  else {
    user = await User.create({
      FullName: fullName,
      Email: email,
      googleId,
      profileImage: payload.picture || "",
      isEmailVerified: true,
      isActive: true,
      lastLoginAt: new Date(),
    });
  }

  // 8. Generate access and refresh tokens
  const accessToken = jwt.sign(
    {
      _id: user._id,
      Email: user.Email,
    },
    process.env.ACCESS_TOKEN_SECRET,
    {
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY,
    }
  );

  const refreshToken = jwt.sign(
    {
      _id: user._id,
    },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: process.env.REFRESH_TOKEN_EXPIRY,
    }
  );

  // 9. Save refresh token
  user.refreshToken = refreshToken;
  await user.save();

  // 10. Return authenticated user
  const loggedInUser = await User.findById(user._id).select(
    "-Password -refreshToken"
  );

  return res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions)
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(
      new ApiResponse(
        200,
        {
          user: loggedInUser,
          accessToken,
        },
        "Google authentication successful"
      )
    );
});



const registerUser = asyncHandler(async (req, res)=>{

    const {fullname, email, password, phone} = req.body; // extract details from the frontend
    console.log("email:-", email);

    if ([fullname, email, password,phone].some((field) => field?.trim() === "")) { 
        throw new ApiError(400, "All fields are required")
    }

    const existUser = await user.findOne({// check if user already exists
         $or: [{ fullname }, { email }]
    });

    if(existUser){
        throw new ApiError(400, "User already exists");
    }

    const user = await user.create({
        fullname,
        email, 
        password,
        phone
    })

    const createdUser = await user.findById(user._id).select(
        "-password -refreshToken"
    )

    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while registering the user")
    }

    return res.status(201).json(
        new ApiResponse(
            200,
            createdUser,
            "User registered successfully")
        )
})

const loginUser = asyncHandler(async(req, res)=>{
    const {email, password} = req.body;

    if ([email, password].some((field) => field?.trim() === "")) { 
        throw new ApiError(400, "All fields are required")
    }

    const user = await user.findOne({
         $or: [{email}, {email}]
    })

    if(!user){
        throw new ApiError(404, "User does not exist")
    }

    const isPasswordValid = await user.isPasswordCorrect(password)

    if(!isPasswordValid){
        throw new ApiError(401, "Invalid password")
    }

    const {accessToken, refreshToken} = await generateAccessAndRefreshToken(user._id);

        return res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions)
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(
        new ApiResponse(
            200,
            {
                user: loggedInUser,
                accessToken,
                refreshToken
            },
            "User logged in Successfully"
        )
    )
})

    const logoutUser = asyncHandler(async(req,res)=>{
        await User.findByIdAndUpdate(
            req.user._id,
            {
                $unset:{
                    refreshToken: 1
                }
            },
            {
                new: true
            }
        )

        return res
            .status(200)
            .clearCookie("accessToken", cookieOptions)
            .clearCookie("refreshToken", cookieOptions)
            .json(
            new ApiResponse(
                200,
                {},
                "User logged out Successfully")
        )

    })

    const refreshAccessToken = asyncHandler(async(req,res) =>{
        const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken

        if(!incomingRefreshToken){
            throw new ApiError(401, "Unauthorized request")
        }

        try {
            const decodedToken = jwt.verify(
                incomingRefreshToken,
                process.env.REFRESH_TOKEN_SECRET
            )

            const user = await user.findById(decodedToken?._id)

            if(!user){
                throw new ApiError(401, "Invalid Access Token")
            }

            if(incomingRefreshToken !== user?.refreshToken){
                throw new ApiError(401, "Invalid Access Token")
            }

            const {accessToken, refreshToken: newRefreshToken} = await generateAccessAndRefreshToken(user._id)

            return res
            .status(200)
            .cookie("accessToken", accessToken, cookieOptions)
            .cookie("refreshToken", newRefreshToken, cookieOptions)
            .json(
            new ApiResponse(
                200,
                {accessToken, refreshToken: newRefreshToken},
                "Access Token Refreshed Successfully"
            )
        )

       
    } catch (error) {
        throw new ApiError(
            401,
            error?.message || "Invalid refresh token")
    }
    })

    const ChangeCurrentPassword = asyncHandler(async(req, res)=>{
        const {oldPassword, newPassword} = req.body

        const user = await user.findById(req.user?._id)

        const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)

        if(!isPasswordCorrect){
            throw new ApiError(400, "Invalid old password")
        }

        user.password = newPassword
        await user.save({ValiditionBeforeSave: false})


        return res
        .status(200)
        .json(new ApiResponse(200,{},"Password changed successfully"))
    })

    const getCurrentUser = asyncHandler(async(req, res) =>{
        return res
        .status(200)
        .json(new ApiResponse(
        200,
        req.user,
        "Current user fetched successfully"
        ))
    })



export {
    googleAuth,
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    ChangeCurrentPassword,
    getCurrentUser
}