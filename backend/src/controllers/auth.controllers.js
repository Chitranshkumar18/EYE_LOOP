import { asyncHandler } from "../utils/asyncHandler.js"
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
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    ChangeCurrentPassword,
    getCurrentUser
}