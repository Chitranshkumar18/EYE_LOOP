import mongoose,{Schema} from "mongoose";

const userSchema = new Schema(
    {
         FullName:{
            type: String,
            required:true,
            trim:true,
            index:true,
        },
        Email:{
            type: String,
            required:true,
            trim:true,
            unique:true,
            lowercase:true
        },
        Password:{
            type: String,
            required:[true,"Password is required"]
        },
        Phone:{
            type: Number,
            required:[true,"Phone Number is required"],
            trim:true,
            unique:true,
            minLength:[10,"Phone Number must be 10 digits"],
            maxLength:[10,"Phone Number must be 10 digits"]
        },
    },
    {timestamps:true})

    export const User = mongoose.model("User", userSchema); // User -->> users

    

    userSchema.methods.generateAccessToken = function(){ // Access token ----->>>Used for normal authenticated requests.(short-lived permission)
    return jwt.sign(
        {
            _id: this._id,
            email: this.email,
            username: this.username,
            fullName: this.fullName
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    )
}

userSchema.methods.generateRefreshToken = function(){ // Refresh token ----->>>Used to obtain a new access token after the access token expires.(long-lived permission)
    return jwt.sign(
        {
            _id: this._id,
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}

 