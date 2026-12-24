import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const connectDB = async () => {
    try {
        const connectionInstance = await mongoose.connect(
            process.env.MONGODB_URI,
            {
                dbName: DB_NAME
            }
        );

        console.log(
            `MongoDB connected: ${connectionInstance.connection.host}`
        );

        // Remove legacy multikey unique index that blocked multiple buyers per listing
        const chatsCollection = connectionInstance.connection.db.collection("chats");
        const chatIndexes = await chatsCollection.indexes().catch(() => []);
        if (chatIndexes.some((idx) => idx.name === "listing_1_participants_1")) {
            await chatsCollection.dropIndex("listing_1_participants_1");
            console.log("Dropped legacy index: listing_1_participants_1");
        }
    } catch (error) {
        console.log("MongoDB connection error:", error);
        process.exit(1);
    }
};

export default connectDB;