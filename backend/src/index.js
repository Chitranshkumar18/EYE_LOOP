import dotenv from "dotenv"
import connectDB from "./config/db.js";
import { app } from "./app.js";

dotenv.config({
    path: './.env'
})



connectDB()
    .then(() => {
        const port = process.env.PORT || 8000;
        app.listen(port, () => {
            console.log(`⚙️  Server is running at port: ${port}`); // This is good because the server starts listening after establishing the database connection.
        });
    })
    .catch((err) => {
        console.log("MongoDB connection failed !!!", err);
    });
