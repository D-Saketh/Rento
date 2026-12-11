import mongoose from "mongoose";
import { validationResult } from "express-validator";
import Bike from "../models/Bike.js";
import Booking from "../models/Booking.js";
import { millisecondsPerDay, parseDateOnly } from "../utils/dateOnly.js";

function validationErrors(req) {
    const result = validationResult(req);

    if (result.isEmpty()) {
        return null;
    }

    return result.array().map(({ path, msg }) => ({ field: path, message: msg }));
}

function sendValidationError(res, errors) {
    return res.status(400).json({ message: "Invalid booking data", errors });
}

function referenceId(reference) {
    return reference?._id?.toString() ?? reference?.toString();
}

function safeBooking(booking) {
    return {
        id: booking._id.toString(),
        bike: referenceId(booking.bike),
        customer: referenceId(booking.customer),
        startDate: booking.startDate.toISOString().slice(0, 10),
        endDate: booking.endDate.toISOString().slice(0, 10),
        totalPrice: booking.totalPrice,
        status: booking.status,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt
    };
}

function hasDateOverlap(startDate, endDate) {
    return {
        startDate: { $lt: endDate },
        endDate: { $gt: startDate }
    };
}

export async function createBooking(req, res) {
    const errors = validationErrors(req);
    if (errors) {
        return sendValidationError(res, errors);
    }

    const { bike: bikeId, startDate: startValue, endDate: endValue } = req.body;
    const startDate = parseDateOnly(startValue);
    const endDate = parseDateOnly(endValue);
    if (!startDate || !endDate || endDate <= startDate) {
        return res.status(400).json({ message: "End date must be after start date" });
    }

    const bike = await Bike.findById(bikeId);
    if (!bike) {
        return res.status(404).json({ message: "Bike not found" });
    }
    if (bike.status !== "approved") {
        return res.status(400).json({ message: "Only approved bikes can be booked" });
    }
    if (bike.owner.toString() === req.user.id) {
        return res.status(403).json({ message: "You cannot book your own bike" });
    }

    const existingBooking = await Booking.exists({
        bike: bike._id,
        status: "approved",
        ...hasDateOverlap(startDate, endDate)
    });
    if (existingBooking) {
        return res.status(400).json({ message: "Bike is unavailable for the selected dates" });
    }

    const rentalDays = Math.max(
        1,
        (endDate.getTime() - startDate.getTime()) / millisecondsPerDay
    );
    const booking = new Booking({
        bike: bike._id,
        customer: req.user.id,
        startDate,
        endDate,
        totalPrice: bike.pricePerDay * rentalDays,
        status: "pending"
    });
    await booking.save();

    return res.status(201).json({
        message: "Booking requested successfully",
        booking: safeBooking(booking)
    });
}

export async function listMyBookings(req, res) {
    const bookings = await Booking.find({ customer: req.user.id }).sort({ createdAt: -1 });

    return res.status(200).json({ bookings: bookings.map(safeBooking) });
}

export async function listAllBookings(req, res) {
    const bookings = await Booking.find({}).sort({ createdAt: -1 });

    return res.status(200).json({ bookings: bookings.map(safeBooking) });
}

export async function getBooking(req, res) {
    const errors = validationErrors(req);
    if (errors) {
        return sendValidationError(res, errors);
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
    }

    if (req.user.role !== "admin" && referenceId(booking.customer) !== req.user.id) {
        return res.status(403).json({ message: "You can only view your own bookings" });
    }

    return res.status(200).json({ booking: safeBooking(booking) });
}

async function changePendingStatus(req, res, status) {
    const errors = validationErrors(req);
    if (errors) {
        return sendValidationError(res, errors);
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
    }
    if (booking.status !== "pending") {
        return res.status(400).json({ message: "Only pending bookings can be changed" });
    }

    booking.status = status;
    await booking.save();

    return res.status(200).json({
        message: `Booking ${status} successfully`,
        booking: safeBooking(booking)
    });
}

export function rejectBooking(req, res) {
    return changePendingStatus(req, res, "rejected");
}

export async function approveBooking(req, res, next) {
    const errors = validationErrors(req);
    if (errors) {
        return sendValidationError(res, errors);
    }

    const session = await mongoose.startSession();
    let result;

    try {
        await session.withTransaction(async () => {
            result = null;

            const booking = await Booking.findById(req.params.id).session(session);
            if (!booking) {
                result = { type: "notFound" };
                return;
            }
            if (booking.status !== "pending") {
                result = { type: "invalidStatus" };
                return;
            }

            // Write the bike in this transaction to serialize approvals for this bike.
            const bike = await Bike.findOneAndUpdate(
                { _id: booking.bike, status: "approved" },
                { $inc: { __v: 1 } },
                { new: true, session, timestamps: false }
            );
            if (!bike) {
                result = { type: "bikeUnavailable" };
                return;
            }

            const conflictingBooking = await Booking.exists({
                bike: booking.bike,
                status: "approved",
                _id: { $ne: booking._id },
                ...hasDateOverlap(booking.startDate, booking.endDate)
            }).session(session);
            if (conflictingBooking) {
                result = { type: "conflict" };
                return;
            }

            booking.status = "approved";
            await booking.save({ session });
            result = { type: "approved", booking };
        });
    } catch (error) {
        return next(error);
    } finally {
        await session.endSession();
    }

    if (result?.type === "notFound") {
        return res.status(404).json({ message: "Booking not found" });
    }
    if (result?.type === "invalidStatus") {
        return res.status(400).json({ message: "Only pending bookings can be approved" });
    }
    if (result?.type === "bikeUnavailable") {
        return res.status(400).json({ message: "Bike is no longer available" });
    }
    if (result?.type === "conflict") {
        return res.status(400).json({ message: "Bike is unavailable for the selected dates" });
    }

    return res.status(200).json({
        message: "Booking approved successfully",
        booking: safeBooking(result.booking)
    });
}

export async function cancelBooking(req, res) {
    const errors = validationErrors(req);
    if (errors) {
        return sendValidationError(res, errors);
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
    }
    if (referenceId(booking.customer) !== req.user.id) {
        return res.status(403).json({ message: "You can only cancel your own bookings" });
    }
    if (!["pending", "approved"].includes(booking.status)) {
        return res.status(400).json({ message: "This booking cannot be cancelled" });
    }

    booking.status = "cancelled";
    await booking.save();

    return res.status(200).json({
        message: "Booking cancelled successfully",
        booking: safeBooking(booking)
    });
}

export async function completeBooking(req, res) {
    const errors = validationErrors(req);
    if (errors) {
        return sendValidationError(res, errors);
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
    }
    if (booking.status !== "approved") {
        return res.status(400).json({ message: "Only approved bookings can be completed" });
    }

    booking.status = "completed";
    await booking.save();

    return res.status(200).json({
        message: "Booking completed successfully",
        booking: safeBooking(booking)
    });
}
