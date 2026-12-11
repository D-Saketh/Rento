import { Router } from "express";
import { body, param } from "express-validator";
import {
    approveBooking,
    cancelBooking,
    completeBooking,
    createBooking,
    getBooking,
    listAllBookings,
    listMyBookings,
    rejectBooking
} from "../controllers/bookingController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";
import { parseDateOnly, utcToday } from "../utils/dateOnly.js";

const router = Router();

function customerOnly(req, res, next) {
    if (req.user.role !== "customer") {
        return res.status(403).json({ message: "Customer access required" });
    }

    return next();
}

const validateBike = body("bike")
    .isMongoId().withMessage("Bike must be a valid MongoDB ID");

const validateStartDate = body("startDate")
    .isString().withMessage("Start date is required")
    .bail()
    .custom((value) => parseDateOnly(value) !== null)
    .withMessage("Start date must use YYYY-MM-DD format")
    .bail()
    .custom((value) => parseDateOnly(value) >= utcToday())
    .withMessage("Start date must be today or later");

const validateEndDate = body("endDate")
    .isString().withMessage("End date is required")
    .bail()
    .custom((value) => parseDateOnly(value) !== null)
    .withMessage("End date must use YYYY-MM-DD format")
    .bail()
    .custom((value, { req }) => {
        const startDate = parseDateOnly(req.body?.startDate);
        const endDate = parseDateOnly(value);
        return startDate !== null && endDate !== null && endDate > startDate;
    })
    .withMessage("End date must be after start date");

const validateBookingId = param("id")
    .isMongoId().withMessage("Booking ID must be a valid MongoDB ID");

router.post(
    "/",
    protect,
    customerOnly,
    validateBike,
    validateStartDate,
    validateEndDate,
    createBooking
);
router.get("/mine", protect, customerOnly, listMyBookings);
router.get("/", protect, adminOnly, listAllBookings);
router.get("/:id", protect, validateBookingId, getBooking);
router.patch("/:id/approve", protect, adminOnly, validateBookingId, approveBooking);
router.patch("/:id/reject", protect, adminOnly, validateBookingId, rejectBooking);
router.patch("/:id/cancel", protect, customerOnly, validateBookingId, cancelBooking);
router.patch("/:id/complete", protect, adminOnly, validateBookingId, completeBooking);

export default router;
