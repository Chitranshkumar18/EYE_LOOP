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