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


export {
    registerUser,
    loginUser,
    logoutUser,
}