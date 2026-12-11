import cors from "cors";
import express from "express";
import authRoutes from "./routes/authRoutes.js";
import bikeRoutes from "./routes/bikeRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";

export function createApp() {
    const app = express();

    app.use(cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173"
    }));

    app.use(express.json());

    app.get("/", (req, res) => {
        res.json({
            message: "Welcome to Rento API"
        });
    });

    app.use("/api/auth", authRoutes);
    app.use("/api/bikes", bikeRoutes);
    app.use("/api/bookings", bookingRoutes);

    app.use((error, req, res, next) => {
        if (res.headersSent) {
            return next(error);
        }

        const status = error.status || 500;
        if (status >= 500) {
            console.error("Request failed with an internal server error");
        }

        return res.status(status).json({
            message: status >= 500 ? "Internal server error" : error.message
        });
    });

    return app;
}
