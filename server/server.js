import dotenv from "dotenv";
import mongoose from "mongoose";
import { createApp } from "./app.js";

dotenv.config();

const app = createApp();
const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to MongoDB");

        app.listen(PORT, () => {
            console.log(`Rento server running on port ${PORT}`);
        });
    } catch {
        console.error("MongoDB connection failed. Check MONGO_URI and Atlas network access.");
        process.exit(1);
    }
}

startServer();